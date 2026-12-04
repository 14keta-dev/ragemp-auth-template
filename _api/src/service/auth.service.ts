import { DrizzleService } from "@/db/drizzle.service";
import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    HttpException,
    HttpStatus,
    Injectable,
    Logger,
    ServiceUnavailableException,
    UnauthorizedException,
} from "@nestjs/common";
import {
    accounts,
    accountSuspensions,
    characterAppearance,
    characters,
    emailVerificationCodes,
    sessions,
} from "@/db/schema";
import { and, count, eq, gt, lt, or, sql } from "drizzle-orm";
import { PasswordHasher } from "@/utils/hashing";
import { compare, hash } from "bcryptjs";
import { randomInt } from "node:crypto";
import { MailService } from "./mail.service";
import { LoginAccountInput, ResumeSessionInput, VerifyEmailInput } from "@/dto";
import { LoginResultType, Sex, } from "@/models";
import { SessionService } from "./session.service";
import { AccessTokenService } from "./access-token.service";

type RegisterAccountParams = {
    username: string;
    email: string;
    password: string;
    rockstarId: string;
    ip: string;
};

type RegisteredAccount = {
    id: string;
    username: string;
    email: string;
};

const CODE_TTL_MINUTES = 15;
const CODE_TTL_MS = CODE_TTL_MINUTES * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

const RESEND_COOLDOWN_MS = 60_000;

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const PASSWORD_SUSPENSION_LADDER = [5 * MIN, 1 * HOUR, 3 * HOUR, 12 * HOUR, 24 * HOUR, 9999 * DAY];
const LADDER_WINDOW = 30 * DAY;

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);
    private dummyHash?: Promise<string>;

    constructor(
        private readonly dbService: DrizzleService,
        private readonly mailService: MailService,
        private readonly passwordHasher: PasswordHasher,
        private readonly sessionService: SessionService,
        private readonly accessTokens: AccessTokenService,
    ) { }

    private tooManyRequests(retryAfterMs: number) {
        return new HttpException(
            {
                message: "Please wait before requesting another code",
                retryAfter: Math.max(1, Math.ceil(retryAfterMs / 1000)),
            },
            HttpStatus.TOO_MANY_REQUESTS,
        );
    }

    private cooldownLeft(currentExpiresAt: Date) {
        return currentExpiresAt.getTime() - CODE_TTL_MS + RESEND_COOLDOWN_MS - Date.now();
    }

    private async newVerificationCode() {
        const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
        return {
            code,
            codeHash: await hash(code, 10),
            expiresAt: new Date(Date.now() + CODE_TTL_MS),
        };
    }

    private async equalizeLoginTiming(password: string) {
        try {
            this.dummyHash ??= this.passwordHasher
                .hash(`timing-equalizer-${randomInt(0, 1_000_000_000)}`)
                .catch((err) => {
                    this.dummyHash = undefined;
                    throw err;
                });
            await this.passwordHasher.compare(password, await this.dummyHash);
        } catch {
            // Timing padding only, never fail the request because of it.
        }
    }

    private async wrongPassword(accountId: string) {
        return this.dbService.db.transaction(async (tx) => {
            const [acc] = await tx
                .select()
                .from(accounts)
                .where(eq(accounts.id, accountId))
                .for("update");

            if (!acc) throw new UnauthorizedException("Invalid username or password");

            if (acc.suspendedUntil && acc.suspendedUntil.getTime() > Date.now()) {
                return {
                    suspendedUntil: acc.suspendedUntil as Date | null,
                    duration: (acc.suspendedUntil.getTime() - Date.now()) as number | null,
                };
            }

            const [{ n: previous }] = await tx
                .select({ n: count() })
                .from(accountSuspensions)
                .where(
                    and(
                        eq(accountSuspensions.accountId, accountId),
                        eq(accountSuspensions.reason, "PASSWORD"),
                        gt(accountSuspensions.startsAt, new Date(Date.now() - LADDER_WINDOW)),
                    ),
                );

            const attempts = acc.failedLoginAttempts + 1;
            const threshold = previous === 0 ? 5 : 1;

            if (attempts < threshold) {
                await tx
                    .update(accounts)
                    .set({ failedLoginAttempts: attempts })
                    .where(eq(accounts.id, accountId));
                return { suspendedUntil: null as Date | null, duration: null as number | null };
            }

            const duration = PASSWORD_SUSPENSION_LADDER[Math.min(previous, PASSWORD_SUSPENSION_LADDER.length - 1)];
            const expiresAt = new Date(Date.now() + duration);

            await tx.insert(accountSuspensions).values({ accountId, reason: "PASSWORD", expiresAt });
            await tx
                .update(accounts)
                .set({ failedLoginAttempts: 0, suspendedUntil: expiresAt, suspensionReason: "PASSWORD" })
                .where(eq(accounts.id, accountId));

            return { suspendedUntil: expiresAt as Date | null, duration: duration as number | null };
        });
    }


    private async suspendPermanently(accountId: string, reason: "ROCKSTAR_ID" | "IP") {
        await this.dbService.db.transaction(async (tx) => {
            await tx.insert(accountSuspensions).values({ accountId, reason, expiresAt: null });
            await tx.delete(sessions).where(eq(sessions.accountId, accountId));
            await tx
                .update(accounts)
                .set({ suspended: true, suspensionReason: reason, suspendedUntil: null })
                .where(eq(accounts.id, accountId));
        });
    }

    private async clearLoginState(account: {
        id: string;
        failedLoginAttempts: number;
        suspendedUntil: Date | null;
    }) {
        if (account.failedLoginAttempts > 0 || account.suspendedUntil) {
            await this.dbService.db
                .update(accounts)
                .set({
                    failedLoginAttempts: 0,
                    suspendedUntil: null,
                    suspensionReason: null,
                })
                .where(eq(accounts.id, account.id));
        }
    }

    private async loadCharacters(accountId: string) {
        const rows = await this.dbService.db
            .select({ character: characters, appearance: characterAppearance, })
            .from(characters)
            .innerJoin(characterAppearance, eq(characterAppearance.characterId, characters.id))
            .where(eq(characters.accountId, accountId))
            .orderBy(characters.slot);

        return rows.map((r) => ({
            ...r.character,
            appearance: { ...r.appearance, sex: r.appearance.sex as Sex },
        }));
    }

    async registerAccount(acc: RegisterAccountParams): Promise<RegisteredAccount> {
        const normalizedEmail = acc.email.trim().toLowerCase();
        const username = acc.username.trim();

        const passwordHash = await this.passwordHasher.hash(acc.password);
        const { code, codeHash, expiresAt } = await this.newVerificationCode();

        try {
            return await this.dbService.db.transaction(async (tx) => {
                const [recent] = await tx
                    .select({ expiresAt: emailVerificationCodes.expiresAt })
                    .from(emailVerificationCodes)
                    .innerJoin(accounts, eq(accounts.id, emailVerificationCodes.accountId))
                    .where(and(eq(accounts.rockstartId, acc.rockstarId), eq(accounts.emailVerified, false)))
                    .limit(1);

                if (recent) {
                    const left = this.cooldownLeft(recent.expiresAt);
                    if (left > 0) throw this.tooManyRequests(left);
                }

                await tx
                    .delete(accounts)
                    .where(and(eq(accounts.rockstartId, acc.rockstarId), eq(accounts.emailVerified, false)));

                const existing = await tx
                    .select({
                        email: accounts.email,
                        username: accounts.username,
                        rockstarId: accounts.rockstartId,
                    })
                    .from(accounts)
                    .where(
                        or(
                            eq(accounts.email, normalizedEmail),
                            // Usernames are case-insensitive: "Bob" and "bob" are the same account.
                            sql`lower(${accounts.username}) = ${username.toLowerCase()}`,
                            eq(accounts.rockstartId, acc.rockstarId),
                        ),
                    );

                if (existing.length > 0) {
                    const conflicts: string[] = [];
                    if (existing.some((r) => r.email === normalizedEmail)) conflicts.push("Email already exists");
                    if (existing.some((r) => r.rockstarId === acc.rockstarId)) conflicts.push("This Rockstar ID is already registered");
                    if (existing.some((r) => r.username.toLowerCase() === username.toLowerCase())) conflicts.push("This username is already in use");
                    throw new ConflictException(conflicts.join(", "));
                }

                const [account] = await tx
                    .insert(accounts)
                    .values({
                        username,
                        email: normalizedEmail,
                        passwordHash,
                        createdAtIp: acc.ip,
                        rockstartId: acc.rockstarId,
                    })
                    .returning({
                        id: accounts.id,
                        username: accounts.username,
                        email: accounts.email,
                    });

                await tx.insert(emailVerificationCodes).values({
                    accountId: account.id,
                    codeHash,
                    expiresAt,
                });

                try {
                    await this.mailService.sendVerificationCode(account.email, account.username, code);
                } catch (err) {
                    this.logger.error(
                        `Verification email failed, rolling back registration of account ${account.id}`,
                        err instanceof Error ? err.stack : String(err),
                    );
                    // Throwing here rolls back everything, including the delete of the old pending account.
                    throw new ServiceUnavailableException("Could not send verification email");
                }

                return account;
            });
        } catch (error) {
            if (error instanceof HttpException) throw error;

            const pgCode = (error as any)?.code ?? (error as any)?.cause?.code;
            if (pgCode === "23505") {
                throw new ConflictException("Email, username or Rockstar ID is already in use");
            }

            this.logger.error("Registration failed", error instanceof Error ? error.stack : String(error));
            throw error;
        }
    }

    async resendVerificationCode(accountId: string): Promise<{ email: string }> {
        try {
            return await this.dbService.db.transaction(async (tx) => {
                const [account] = await tx
                    .select({
                        id: accounts.id,
                        username: accounts.username,
                        email: accounts.email,
                        emailVerified: accounts.emailVerified,
                    })
                    .from(accounts)
                    .where(eq(accounts.id, accountId))
                    .for("update");

                if (!account || account.emailVerified) {
                    throw new BadRequestException("Nothing to verify");
                }

                const [current] = await tx
                    .select({ expiresAt: emailVerificationCodes.expiresAt })
                    .from(emailVerificationCodes)
                    .where(eq(emailVerificationCodes.accountId, accountId))
                    .limit(1);

                if (current) {
                    const left = this.cooldownLeft(current.expiresAt);
                    if (left > 0) throw this.tooManyRequests(left);
                }

                const { code, codeHash, expiresAt } = await this.newVerificationCode();

                await tx
                    .delete(emailVerificationCodes)
                    .where(eq(emailVerificationCodes.accountId, accountId));
                await tx.insert(emailVerificationCodes).values({ accountId, codeHash, expiresAt });

                try {
                    await this.mailService.sendVerificationCode(account.email, account.username, code);
                } catch (err) {
                    this.logger.error(
                        `Resending verification email failed for account ${account.id}`,
                        err instanceof Error ? err.stack : String(err),
                    );
                    throw new ServiceUnavailableException("Could not send verification email");
                }

                return { email: account.email };
            });
        } catch (error) {
            if (error instanceof HttpException) throw error;

            this.logger.error("Resend failed", error instanceof Error ? error.stack : String(error));
            throw error;
        }
    }

    async verifyEmail(input: VerifyEmailInput): Promise<boolean> {
        const { code, accountId } = input;

        const [row] = await this.dbService.db
            .update(emailVerificationCodes)
            .set({ attempts: sql`${emailVerificationCodes.attempts} + 1` })
            .where(
                and(
                    eq(emailVerificationCodes.accountId, accountId),
                    gt(emailVerificationCodes.expiresAt, new Date()),
                    lt(emailVerificationCodes.attempts, MAX_CODE_ATTEMPTS),
                ),
            )
            .returning({ codeHash: emailVerificationCodes.codeHash });

        if (!row) {
            throw new BadRequestException("Invalid or expired code");
        }

        const matches = await compare(code, row.codeHash);
        if (!matches) {
            throw new BadRequestException("Invalid or expired code");
        }

        await this.dbService.db.transaction(async (tx) => {
            await tx
                .update(accounts)
                .set({ emailVerified: true })
                .where(eq(accounts.id, accountId));

            await tx
                .delete(emailVerificationCodes)
                .where(eq(emailVerificationCodes.accountId, accountId));
        });

        return true;
    }

    async login(dto: LoginAccountInput): Promise<LoginResultType> {
        const username = dto.username.trim();

        const [account] = await this.dbService.db
            .select()
            .from(accounts)
            .where(sql`lower(${accounts.username}) = ${username.toLowerCase()}`)
            .limit(1);

        if (!account) {
            await this.equalizeLoginTiming(dto.password);
            throw new UnauthorizedException("Invalid username or password");
        }

        if (account.suspended && !account.suspendedUntil) {
            throw new ForbiddenException({
                message: "Account is suspended",
                duration: null,
            });
        }

        if (account.suspendedUntil && account.suspendedUntil.getTime() > Date.now()) {
            throw new ForbiddenException({
                message: "Account is temporarily suspended",
                suspendedUntil: account.suspendedUntil,
                duration: account.suspendedUntil.getTime() - Date.now(),
            });
        }

        const passwordOk = await this.passwordHasher.compare(dto.password, account.passwordHash);

        if (!passwordOk) {
            if (dto.rockstarId !== account.rockstartId) {
                throw new UnauthorizedException("Invalid username or password");
            }

            const { suspendedUntil, duration } = await this.wrongPassword(account.id);
            if (suspendedUntil) {
                throw new ForbiddenException({
                    message: "Too many wrong passwords, account suspended",
                    suspendedUntil,
                    duration,
                });
            }
            throw new UnauthorizedException("Invalid username or password");
        }

        if (!account.emailVerified) {
            throw new ForbiddenException("Email not verified. Sign up again to get a new code.");
        }

        if (dto.rockstarId !== account.rockstartId) {
            await this.suspendPermanently(account.id, "ROCKSTAR_ID");
            throw new ForbiddenException({
                message: "Account is suspended",
                duration: null,
            });
        }

        if (dto.ip !== account.createdAtIp) {
            this.logger.warn(`Account ${account.id} logged in from a different IP than at registration`);
        }

        await this.clearLoginState(account);

        let sessionToken: string | undefined;
        if (dto.rememberMe && dto.serial) {
            sessionToken = await this.sessionService.create(account.id, dto.serial, dto.ip);
        }

        const characterList = await this.loadCharacters(account.id);

        return {
            account: { id: account.id, username: account.username },
            characters: characterList,
            sessionToken,
            accessToken: await this.accessTokens.issue(account.id),
        };
    }

    async resumeSession(dto: ResumeSessionInput): Promise<LoginResultType> {
        const found = await this.sessionService.lookup(dto.token);
        if (!found) throw new UnauthorizedException("Invalid or expired session");

        const { session, account } = found;

        if (session.expiresAt.getTime() <= Date.now()) {
            await this.sessionService.deleteById(session.id);
            throw new UnauthorizedException("Invalid or expired session");
        }

        if (session.serial !== dto.serial) {
            await this.sessionService.deleteById(session.id);
            throw new UnauthorizedException("Invalid or expired session");
        }

        if (dto.rockstarId !== account.rockstartId) {
            await this.sessionService.revokeAll(account.id);
            throw new UnauthorizedException("Invalid or expired session");
        }

        if (account.suspended && !account.suspendedUntil) {
            throw new ForbiddenException({ message: "Account is suspended", duration: null });
        }
        if (account.suspendedUntil && account.suspendedUntil.getTime() > Date.now()) {
            throw new ForbiddenException({
                message: "Account is temporarily suspended",
                suspendedUntil: account.suspendedUntil,
                duration: account.suspendedUntil.getTime() - Date.now(),
            });
        }
        if (!account.emailVerified) {
            throw new ForbiddenException("Email not verified. Sign up again to get a new code.");
        }

        if (dto.ip !== session.ip) {
            this.logger.warn(`Session of account ${account.id} resumed from a different IP`);
        }

        await this.clearLoginState(account);

        const sessionToken = await this.sessionService.rotate(session, dto.ip);
        if (!sessionToken) throw new UnauthorizedException("Invalid or expired session");

        const characterList = await this.loadCharacters(account.id);

        return {
            account: { id: account.id, username: account.username },
            characters: characterList,
            sessionToken,
            accessToken: await this.accessTokens.issue(account.id),
        };
    }

    async logout(accessToken: string) {
        await this.accessTokens.revoke(accessToken);
    }

    async revokeSession(token: string) {
        await this.sessionService.revoke(token);
    }
}