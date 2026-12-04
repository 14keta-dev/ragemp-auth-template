import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Logger,
    ServiceUnavailableException,
    UnauthorizedException,
} from "@nestjs/common";
import { hash } from "bcryptjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accounts, accountSuspensions } from "@/db/schema";
import { AuthService } from "@/service";

vi.mock("@/utils/env", () => ({
    env: { NODE_ENV: "test", LOG_LEVEL: "error", DATABASE_URL: "postgresql://unused" },
}));

type Op = "select" | "insert" | "update" | "delete";
type Call = { op: Op; table?: unknown; data?: any };

function createFakeDb() {
    const results: Record<Op, unknown[]> = { select: [], insert: [], update: [], delete: [] };
    const calls: Call[] = [];

    const start = (op: Op) => (target?: unknown) => {
        const call: Call = { op, table: op === "select" ? undefined : target };
        calls.push(call);

        const chain: any = new Proxy(
            {},
            {
                get(_, prop) {
                    if (prop === "then") {
                        const next = results[op].shift() ?? [];
                        const promise = next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
                        return promise.then.bind(promise);
                    }
                    return (arg: unknown) => {
                        if (prop === "values" || prop === "set") call.data = arg;
                        if (prop === "from") call.table = arg;
                        return chain;
                    };
                },
            },
        );
        return chain;
    };

    const db: any = {
        select: start("select"),
        insert: start("insert"),
        update: start("update"),
        delete: start("delete"),
        transaction: (cb: (tx: unknown) => unknown) => cb(db),
    };

    return {
        db,
        calls,
        queue: (op: Op, ...values: unknown[]) => results[op].push(...values),
        find: (op: Op, table: unknown) => calls.filter((c) => c.op === op && c.table === table),
    };
}

const NOW = new Date("2026-01-15T12:00:00Z");
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const makeAccount = (overrides: Record<string, unknown> = {}) => ({
    id: "acc-1",
    username: "Bob",
    email: "bob@gmail.com",
    emailVerified: true,
    passwordHash: "stored-hash",
    rockstartId: "123",
    createdAtIp: "203.0.113.7",
    failedLoginAttempts: 0,
    suspended: false,
    suspensionReason: null,
    suspendedUntil: null as Date | null,
    ...overrides,
});

const loginInput = {
    username: "Bob",
    password: "correct-password",
    rockstarId: "123",
    ip: "203.0.113.7",
};

describe("AuthService", () => {
    let fake: ReturnType<typeof createFakeDb>;
    let mail: any;
    let hasher: any;
    let sessionService: any;
    let accessTokens: any;
    let service: AuthService;

    const errorFrom = (promise: Promise<unknown>): Promise<any> =>
        promise.then(
            () => {
                throw new Error("Expected the call to fail");
            },
            (err) => err,
        );

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(NOW);
        vi.spyOn(Logger.prototype, "error").mockImplementation(() => { });
        vi.spyOn(Logger.prototype, "warn").mockImplementation(() => { });

        fake = createFakeDb();
        mail = { sendVerificationCode: vi.fn().mockResolvedValue(undefined) };
        hasher = {
            hash: vi.fn().mockResolvedValue("new-hash"),
            compare: vi.fn().mockResolvedValue(true),
        };
        sessionService = {
            create: vi.fn().mockResolvedValue("session-token"),
            lookup: vi.fn(),
            rotate: vi.fn().mockResolvedValue("rotated-token"),
            deleteById: vi.fn(),
            revoke: vi.fn(),
            revokeAll: vi.fn(),
        };
        accessTokens = { issue: vi.fn().mockResolvedValue("access-token"), revoke: vi.fn() };

        service = new AuthService(
            { db: fake.db } as any,
            mail,
            hasher,
            sessionService,
            accessTokens,
        );
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    describe("registerAccount", () => {
        const input = {
            username: "  Bob ",
            email: " Bob@Gmail.com ",
            password: "password123",
            rockstarId: "123",
            ip: "203.0.113.7",
        };
        const created = { id: "acc-1", username: "Bob", email: "bob@gmail.com" };

        it("normalizes input, saves the account and emails a 6-digit code", async () => {
            fake.queue("insert", [created]);

            await expect(service.registerAccount(input)).resolves.toEqual(created);

            expect(fake.find("insert", accounts)[0].data).toMatchObject({
                username: "Bob",
                email: "bob@gmail.com",
                passwordHash: "new-hash",
            });
            expect(mail.sendVerificationCode).toHaveBeenCalledWith(
                "bob@gmail.com",
                "Bob",
                expect.stringMatching(/^\d{6}$/),
            );
        });

        it("reports every conflicting field", async () => {
            fake.queue("select", [], [{ email: "bob@gmail.com", username: "BOB", rockstarId: "123" }]);

            const err = await errorFrom(service.registerAccount(input));

            expect(err).toBeInstanceOf(ConflictException);
            expect(err.message).toBe(
                "Email already exists, This Rockstar ID is already registered, This username is already in use",
            );
        });

        it("applies the resend cooldown to a pending registration", async () => {
            fake.queue("select", [{ expiresAt: new Date(NOW.getTime() + 15 * MIN) }]);

            const err = await errorFrom(service.registerAccount(input));

            expect(err.getStatus()).toBe(429);
            expect(err.getResponse()).toMatchObject({ retryAfter: 60 });
        });

        it("returns 503 when the email cannot be sent", async () => {
            fake.queue("insert", [created]);
            mail.sendVerificationCode.mockRejectedValue(new Error("smtp down"));

            await expect(service.registerAccount(input)).rejects.toThrow(ServiceUnavailableException);
        });

        it("maps a unique violation to 409", async () => {
            fake.queue("insert", Object.assign(new Error("duplicate"), { cause: { code: "23505" } }));

            await expect(service.registerAccount(input)).rejects.toThrow(ConflictException);
        });
    });

    describe("resendVerificationCode", () => {
        const pending = makeAccount({ emailVerified: false });

        it.each([
            ["missing", []],
            ["already verified", [makeAccount()]],
        ])("rejects an account that is %s", async (_, rows) => {
            fake.queue("select", rows);

            await expect(service.resendVerificationCode("acc-1")).rejects.toThrow(BadRequestException);
        });

        it("enforces the cooldown", async () => {
            fake.queue("select", [pending], [{ expiresAt: new Date(NOW.getTime() + 15 * MIN - 20_000) }]);

            const err = await errorFrom(service.resendVerificationCode("acc-1"));

            expect(err.getResponse()).toMatchObject({ retryAfter: 40 });
            expect(mail.sendVerificationCode).not.toHaveBeenCalled();
        });

        it("sends a new code after the cooldown", async () => {
            fake.queue("select", [pending], [{ expiresAt: new Date(NOW.getTime() + 13 * MIN) }]);

            await expect(service.resendVerificationCode("acc-1")).resolves.toEqual({ email: "bob@gmail.com" });
            expect(mail.sendVerificationCode).toHaveBeenCalledOnce();
        });
    });

    describe("verifyEmail", () => {
        const input = { accountId: "acc-1", code: "042917" };

        it("rejects when there is no usable code (expired or too many attempts)", async () => {
            await expect(service.verifyEmail(input)).rejects.toThrow(BadRequestException);
        });

        it("rejects a wrong code without verifying the account", async () => {
            fake.queue("update", [{ codeHash: await hash("111111", 4) }]);

            await expect(service.verifyEmail(input)).rejects.toThrow(BadRequestException);
            expect(fake.find("update", accounts)).toHaveLength(0);
        });

        it("verifies the account with the right code", async () => {
            fake.queue("update", [{ codeHash: await hash(input.code, 4) }]);

            await expect(service.verifyEmail(input)).resolves.toBe(true);
            expect(fake.find("update", accounts)[0].data).toEqual({ emailVerified: true });
        });
    });

    describe("login", () => {
        it("rejects an unknown user but still does the password work", async () => {
            await expect(service.login(loginInput)).rejects.toThrow(UnauthorizedException);
            expect(hasher.compare).toHaveBeenCalledOnce();
        });

        it.each([
            ["permanent", { suspended: true }],
            ["temporary", { suspendedUntil: new Date(NOW.getTime() + HOUR) }],
        ])("blocks a %s suspension before checking the password", async (_, state) => {
            fake.queue("select", [makeAccount(state)]);

            await expect(service.login(loginInput)).rejects.toThrow(ForbiddenException);
            expect(hasher.compare).not.toHaveBeenCalled();
        });

        it("does not count wrong passwords from another Rockstar ID", async () => {
            fake.queue("select", [makeAccount()]);
            hasher.compare.mockResolvedValue(false);

            await expect(service.login({ ...loginInput, rockstarId: "999" })).rejects.toThrow(
                UnauthorizedException,
            );
            expect(fake.find("update", accounts)).toHaveLength(0);
        });

        it("counts a wrong password below the threshold", async () => {
            const account = makeAccount({ failedLoginAttempts: 3 });
            fake.queue("select", [account], [account], [{ n: 0 }]);
            hasher.compare.mockResolvedValue(false);

            await expect(service.login(loginInput)).rejects.toThrow(UnauthorizedException);
            expect(fake.find("update", accounts)[0].data).toEqual({ failedLoginAttempts: 4 });
        });

        it.each([
            { previous: 0, failed: 4, duration: 5 * MIN },
            { previous: 1, failed: 0, duration: HOUR },
            { previous: 2, failed: 0, duration: 3 * HOUR },
            { previous: 3, failed: 0, duration: 12 * HOUR },
            { previous: 4, failed: 0, duration: 24 * HOUR },
            { previous: 10, failed: 0, duration: 9999 * DAY },
        ])("suspends for $duration ms after $previous earlier suspensions", async ({ previous, failed, duration }) => {
            const account = makeAccount({ failedLoginAttempts: failed });
            fake.queue("select", [account], [account], [{ n: previous }]);
            hasher.compare.mockResolvedValue(false);

            const err = await errorFrom(service.login(loginInput));

            expect(err).toBeInstanceOf(ForbiddenException);
            expect(err.getResponse()).toMatchObject({
                duration,
                suspendedUntil: new Date(NOW.getTime() + duration),
            });
            expect(fake.find("insert", accountSuspensions)[0].data).toMatchObject({ reason: "PASSWORD" });
        });

        it("rejects an unverified account", async () => {
            fake.queue("select", [makeAccount({ emailVerified: false })]);

            await expect(service.login(loginInput)).rejects.toThrow(ForbiddenException);
            expect(accessTokens.issue).not.toHaveBeenCalled();
        });

        it("suspends permanently on a correct password with another Rockstar ID", async () => {
            fake.queue("select", [makeAccount()]);

            await expect(service.login({ ...loginInput, rockstarId: "999" })).rejects.toThrow(ForbiddenException);
            expect(fake.find("insert", accountSuspensions)[0].data).toMatchObject({
                reason: "ROCKSTAR_ID",
                expiresAt: null,
            });
            expect(fake.find("update", accounts)[0].data).toMatchObject({ suspended: true });
        });

        it("returns the account and an access token without a session by default", async () => {
            fake.queue("select", [makeAccount()], []);

            await expect(service.login(loginInput)).resolves.toEqual({
                account: { id: "acc-1", username: "Bob" },
                characters: [],
                sessionToken: undefined,
                accessToken: "access-token",
            });
            expect(sessionService.create).not.toHaveBeenCalled();
        });

        it("creates a session when rememberMe and serial are given", async () => {
            fake.queue("select", [makeAccount()], []);

            const result = await service.login({ ...loginInput, rememberMe: true, serial: "pc-1" });

            expect(result.sessionToken).toBe("session-token");
            expect(sessionService.create).toHaveBeenCalledWith("acc-1", "pc-1", loginInput.ip);
        });
    });

    describe("resumeSession", () => {
        const input = { token: "a".repeat(64), rockstarId: "123", serial: "pc-1", ip: "203.0.113.7" };

        const found = (session: Record<string, unknown> = {}) => ({
            account: makeAccount(),
            session: {
                id: "ses-1",
                serial: "pc-1",
                ip: "203.0.113.7",
                expiresAt: new Date(NOW.getTime() + DAY),
                ...session,
            },
        });

        it("rejects an unknown token", async () => {
            sessionService.lookup.mockResolvedValue(null);

            await expect(service.resumeSession(input)).rejects.toThrow(UnauthorizedException);
        });

        it.each([
            ["expired", { expiresAt: NOW }],
            ["from another device", { serial: "pc-2" }],
        ])("deletes a session that is %s", async (_, session) => {
            sessionService.lookup.mockResolvedValue(found(session));

            await expect(service.resumeSession(input)).rejects.toThrow(UnauthorizedException);
            expect(sessionService.deleteById).toHaveBeenCalledWith("ses-1");
        });

        it("revokes all sessions on a Rockstar ID mismatch", async () => {
            sessionService.lookup.mockResolvedValue(found());

            await expect(service.resumeSession({ ...input, rockstarId: "999" })).rejects.toThrow(
                UnauthorizedException,
            );
            expect(sessionService.revokeAll).toHaveBeenCalledWith("acc-1");
        });

        it("rejects when the token was already rotated", async () => {
            sessionService.lookup.mockResolvedValue(found());
            sessionService.rotate.mockResolvedValue(null);

            await expect(service.resumeSession(input)).rejects.toThrow(UnauthorizedException);
            expect(accessTokens.issue).not.toHaveBeenCalled();
        });

        it("returns rotated tokens", async () => {
            sessionService.lookup.mockResolvedValue(found());

            await expect(service.resumeSession(input)).resolves.toMatchObject({
                sessionToken: "rotated-token",
                accessToken: "access-token",
            });
        });
    });

    describe("logout and revokeSession", () => {
        it("delegate to the matching token service", async () => {
            await service.logout("access");
            await service.revokeSession("session");

            expect(accessTokens.revoke).toHaveBeenCalledWith("access");
            expect(sessionService.revoke).toHaveBeenCalledWith("session");
        });
    });
});