import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";
import { eq, lt } from "drizzle-orm";
import { DrizzleService } from "@/db/drizzle.service";
import { accessTokens, accounts, type AccessToken } from "@/db/schema";

const ACCESS_TTL_MS = 2 * 60 * 60 * 1000;        
const SLIDE_WHEN_BELOW_MS = ACCESS_TTL_MS / 2;   
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

@Injectable()
export class AccessTokenService implements OnModuleInit, OnModuleDestroy {
    private timer?: NodeJS.Timeout;

    constructor(private readonly dbService: DrizzleService) { }

    onModuleInit() {
        this.timer = setInterval(() => void this.cleanupExpired().catch(() => { }), CLEANUP_INTERVAL_MS);
        this.timer.unref();
    }

    onModuleDestroy() {
        if (this.timer) clearInterval(this.timer);
    }

    async issue(accountId: string): Promise<string> {
        const token = randomBytes(32).toString("hex");
        await this.dbService.db.transaction(async (tx) => {
            await tx.delete(accessTokens).where(eq(accessTokens.accountId, accountId));
            await tx.insert(accessTokens).values({
                accountId,
                tokenHash: hashToken(token),
                expiresAt: new Date(Date.now() + ACCESS_TTL_MS),
            });
        });
        return token;
    }

    async lookup(token: string) {
        const [row] = await this.dbService.db
            .select({ token: accessTokens, account: accounts })
            .from(accessTokens)
            .innerJoin(accounts, eq(accounts.id, accessTokens.accountId))
            .where(eq(accessTokens.tokenHash, hashToken(token)))
            .limit(1);
        return row ?? null;
    }

    async slide(row: AccessToken) {
        if (row.expiresAt.getTime() - Date.now() > SLIDE_WHEN_BELOW_MS) return;
        await this.dbService.db
            .update(accessTokens)
            .set({ expiresAt: new Date(Date.now() + ACCESS_TTL_MS) })
            .where(eq(accessTokens.id, row.id));
    }

    async deleteById(id: string) {
        await this.dbService.db.delete(accessTokens).where(eq(accessTokens.id, id));
    }

    async revoke(token: string) {
        await this.dbService.db.delete(accessTokens).where(eq(accessTokens.tokenHash, hashToken(token)));
    }

    async revokeAll(accountId: string) {
        await this.dbService.db.delete(accessTokens).where(eq(accessTokens.accountId, accountId));
    }

    async cleanupExpired() {
        await this.dbService.db.delete(accessTokens).where(lt(accessTokens.expiresAt, new Date()));
    }
}