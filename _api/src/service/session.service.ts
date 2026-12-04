import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq, inArray, lt } from "drizzle-orm";
import { DrizzleService } from "@/db/drizzle.service";
import { accounts, sessions, type Session } from "@/db/schema";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS_PER_ACCOUNT = 3;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(32).toString("hex");

@Injectable()
export class SessionService implements OnModuleInit, OnModuleDestroy {
    private timer?: NodeJS.Timeout;

    constructor(private readonly dbService: DrizzleService) { }

    onModuleInit() {
        this.timer = setInterval(() => void this.cleanupExpired().catch(() => { }), CLEANUP_INTERVAL_MS);
        this.timer.unref();
    }

    onModuleDestroy() {
        if (this.timer) clearInterval(this.timer);
    }

    async create(accountId: string, serial: string, ip: string): Promise<string> {
        const token = newToken();

        await this.dbService.db.transaction(async (tx) => {
            await tx
                .delete(sessions)
                .where(and(eq(sessions.accountId, accountId), eq(sessions.serial, serial)));

            const existing = await tx
                .select({ id: sessions.id })
                .from(sessions)
                .where(eq(sessions.accountId, accountId))
                .orderBy(asc(sessions.lastUsedAt));

            const excess = existing.length - (MAX_SESSIONS_PER_ACCOUNT - 1);
            if (excess > 0) {
                await tx
                    .delete(sessions)
                    .where(inArray(sessions.id, existing.slice(0, excess).map((s) => s.id)));
            }

            await tx.insert(sessions).values({
                accountId,
                tokenHash: hashToken(token),
                serial,
                ip,
                expiresAt: new Date(Date.now() + SESSION_TTL_MS),
            });
        });

        return token;
    }

    async lookup(token: string) {
        const [row] = await this.dbService.db
            .select({ session: sessions, account: accounts })
            .from(sessions)
            .innerJoin(accounts, eq(accounts.id, sessions.accountId))
            .where(eq(sessions.tokenHash, hashToken(token)))
            .limit(1);
        return row ?? null;
    }

    async rotate(session: Session, ip: string): Promise<string | null> {
        const token = newToken();
        const updated = await this.dbService.db
            .update(sessions)
            .set({
                tokenHash: hashToken(token),
                ip,
                lastUsedAt: new Date(),
                expiresAt: new Date(Date.now() + SESSION_TTL_MS),
            })
            .where(and(eq(sessions.id, session.id), eq(sessions.tokenHash, session.tokenHash)))
            .returning({ id: sessions.id });

        return updated.length ? token : null;
    }

    async deleteById(id: string) {
        await this.dbService.db.delete(sessions).where(eq(sessions.id, id));
    }

    async revoke(token: string) {
        await this.dbService.db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
    }

    async revokeAll(accountId: string) {
        await this.dbService.db.delete(sessions).where(eq(sessions.accountId, accountId));
    }

    async cleanupExpired() {
        await this.dbService.db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
    }
}