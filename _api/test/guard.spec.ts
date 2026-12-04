import { AccessTokenGuard, Public } from "@/common/acess-token.guard";
import { ServerKeyGuard, SkipServerKey } from "@/common/server-key.guard";
import { ExecutionContext, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { env } = vi.hoisted(() => ({
    env: { NODE_ENV: "test", LOG_LEVEL: "error", DATABASE_URL: "postgresql://unused", SERVER_KEY: "" },
}));
vi.mock("@/utils/env", () => ({ env }));

const SERVER_KEY = "k".repeat(32);
const TOKEN = "a".repeat(64);

class Routes {
    @Public()
    open() { }

    @SkipServerKey()
    skipped() { }

    closed() { }
}

function contextFor(route: keyof Routes, headers: Record<string, string | string[]> = {}) {
    const req: any = { headers };
    const context = {
        getHandler: () => Routes.prototype[route],
        getClass: () => Routes,
        switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;
    return { context, req };
}

describe("ServerKeyGuard", () => {
    let guard: ServerKeyGuard;

    beforeEach(() => {
        env.SERVER_KEY = SERVER_KEY;
        guard = new ServerKeyGuard(new Reflector());
    });

    it.each(["", "k".repeat(31)])("refuses to start with the key %j", (key) => {
        env.SERVER_KEY = key;

        expect(() => new ServerKeyGuard(new Reflector())).toThrow("at least 32 characters");
    });

    it("accepts the correct key", () => {
        const { context } = contextFor("closed", { "x-server-key": SERVER_KEY });

        expect(guard.canActivate(context)).toBe(true);
    });

    it.each([
        ["missing", {}],
        ["wrong", { "x-server-key": "x".repeat(32) }],
        ["sent twice", { "x-server-key": [SERVER_KEY, SERVER_KEY] }],
    ])("rejects a key that is %s", (_, headers) => {
        const { context } = contextFor("closed", headers);

        expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    });

    it("still requires the key on @Public routes", () => {
        const { context } = contextFor("open");

        expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
    });

    it("lets @SkipServerKey routes through", () => {
        const { context } = contextFor("skipped");

        expect(guard.canActivate(context)).toBe(true);
    });
});

describe("AccessTokenGuard", () => {
    let tokens: any;
    let guard: AccessTokenGuard;

    const found = (account: Record<string, unknown> = {}, expiresInMs = 60_000) => ({
        token: { id: "tok-1", expiresAt: new Date(Date.now() + expiresInMs) },
        account: {
            id: "acc-1",
            username: "Bob",
            emailVerified: true,
            suspended: false,
            suspendedUntil: null,
            ...account,
        },
    });

    const bearer = () => contextFor("closed", { authorization: `Bearer ${TOKEN}` });

    beforeEach(() => {
        tokens = { lookup: vi.fn(), slide: vi.fn(), deleteById: vi.fn() };
        guard = new AccessTokenGuard(new Reflector(), tokens);
    });

    it.each(["open", "skipped"] as const)("skips the token check on the %s route", async (route) => {
        await expect(guard.canActivate(contextFor(route).context)).resolves.toBe(true);
        expect(tokens.lookup).not.toHaveBeenCalled();
    });

    it.each([
        ["no header", undefined],
        ["another scheme", `Basic ${TOKEN}`],
        ["no token", "Bearer"],
        ["a short token", "Bearer abc"],
        ["an uppercase token", `Bearer ${TOKEN.toUpperCase()}`],
    ])("rejects %s without querying the database", async (_, authorization) => {
        const headers: Record<string, string> = authorization ? { authorization } : {};

        await expect(guard.canActivate(contextFor("closed", headers).context)).rejects.toThrow(
            UnauthorizedException,
        );
        expect(tokens.lookup).not.toHaveBeenCalled();
    });

    it("rejects an unknown token", async () => {
        tokens.lookup.mockResolvedValue(null);

        await expect(guard.canActivate(bearer().context)).rejects.toThrow(UnauthorizedException);
        expect(tokens.deleteById).not.toHaveBeenCalled();
    });

    it("deletes an expired token", async () => {
        tokens.lookup.mockResolvedValue(found({}, -1));

        await expect(guard.canActivate(bearer().context)).rejects.toThrow(UnauthorizedException);
        expect(tokens.deleteById).toHaveBeenCalledWith("tok-1");
    });

    it.each([
        ["permanently suspended", { suspended: true }],
        ["temporarily suspended", { suspendedUntil: new Date(Date.now() + 3_600_000) }],
        ["unverified", { emailVerified: false }],
    ])("forbids an account that is %s", async (_, account) => {
        tokens.lookup.mockResolvedValue(found(account));

        await expect(guard.canActivate(bearer().context)).rejects.toThrow(ForbiddenException);
        expect(tokens.slide).not.toHaveBeenCalled();
    });

    it("allows an account whose suspension has ended", async () => {
        tokens.lookup.mockResolvedValue(found({ suspendedUntil: new Date(Date.now() - 1000) }));

        await expect(guard.canActivate(bearer().context)).resolves.toBe(true);
    });

    it("attaches the auth context and slides the token", async () => {
        const row = found();
        tokens.lookup.mockResolvedValue(row);
        const { context, req } = bearer();

        await expect(guard.canActivate(context)).resolves.toBe(true);
        expect(req.auth).toEqual({ accountId: "acc-1", username: "Bob", accessToken: TOKEN });
        expect(tokens.slide).toHaveBeenCalledWith(row.token);
    });
});