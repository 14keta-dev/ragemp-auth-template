import type { ApiCharacter } from "@/shared";
import type { ApiError } from "@/utils";
import { CharacterEditorServiceHandler } from "../CharacterCreation/CharacterEditorServiceHandler";
import { authConfig } from "./config";
import { AuthText } from "./messages";
import { OnlineAccounts } from "./onlineAccounts";
import { AuthStatus } from "./status";
import type { LoginResult } from "./types";
import { isSessionToken, validateLogin, validateRegister, validateVerifyCode, type Validation } from "./validator";
import { ApiResult, AuthApi, AuthApiPort } from "./authApi";
import { AuthClientBridge } from "./bridge";
import { describeApiError } from "./authErros";
import { startCharacterFlow } from "@/CharacterSelect/flow";

type Verification = {
    accountId: string;
    email: string;
    cooldownSec: number;
    lastSentAt: number;
    resends: number;
};

export interface AuthSessionDeps {
    onEnd: (session: AuthSession) => void;
    api?: AuthApiPort;
    bridge?: AuthClientBridge;
}

export class AuthSession {
    readonly id: number;

    private readonly api: AuthApiPort;
    private readonly bridge: AuthClientBridge;
    private readonly onEnd: (session: AuthSession) => void;

    private timer: ReturnType<typeof setTimeout> | null = null;
    private verification: Verification | null = null;
    private characters: ApiCharacter[] = [];
    private failures = 0;
    private shows = 0;
    private lastShowAt = 0;
    private busy = false;
    private finished = false;

    constructor(readonly player: PlayerMp, deps: AuthSessionDeps) {
        this.id = player.id;
        this.api = deps.api ?? AuthApi;
        this.bridge = deps.bridge ?? new AuthClientBridge(player);
        this.onEnd = deps.onEnd;

        player.accountId = undefined;
        player.character = undefined;
        player.characterIds = undefined;

        this.armDeadline(authConfig.authTimeoutMs);
    }

    show() {
        if (this.isStale()) return;
        const now = Date.now();
        if (now - this.lastShowAt < authConfig.showMinIntervalMs || this.shows >= authConfig.maxShowsPerSession) return;
        this.lastShowAt = now;
        this.shows += 1;

        this.bridge.preset();
        if (this.verification) {
            this.bridge.verifyRequired(this.verification.email, this.cooldownLeftSec(this.verification));
        }
    }

    dispose() {
        this.finished = true;
        this.clearTimer();
        this.onEnd(this);
    }

    reportTampering() {
        if (this.isStale()) return;
        this.registerFailure();
    }

    private isStale() {
        return this.finished || !this.bridge.isAlive;
    }

    private armDeadline(ms: number) {
        this.clearTimer();
        this.timer = setTimeout(() => this.end(AuthStatus.Timeout), ms);
    }

    private clearTimer() {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
    }

    private registerFailure() {
        this.failures += 1;
        if (this.failures >= authConfig.maxFailedAttempts) this.end(AuthStatus.Flood);
    }

    private end(status: AuthStatus) {
        if (this.finished) return;
        this.finished = true;
        this.clearTimer();

        try {
            switch (status) {
                case AuthStatus.Timeout:
                    this.bridge.notifyError(AuthText.timeout);
                    this.bridge.kickLater(AuthText.kickReason);
                    break;
                case AuthStatus.Flood:
                    this.bridge.notifyError(AuthText.tooManyAttempts);
                    this.bridge.kickLater(AuthText.kickReason);
                    break;
                case AuthStatus.Success:
                    this.enterGame();
                    break;
            }
        } catch (error) {
            console.error("[auth] ending session failed", error);
            this.bridge.notifyError(AuthText.generic);
            this.bridge.kickLater(AuthText.kickReasonError);
        } finally {
            this.onEnd(this);
        }
    }

    private enterGame() {
        this.bridge.success();

        startCharacterFlow(this.player, this.characters);
    }

    private async exclusive(task: () => Promise<void>) {
        if (this.busy || this.finished) return;
        this.busy = true;
        try {
            await task();
        } catch (error) {
            console.error("[auth] unexpected error", error);
            this.bridge.notifyError(AuthText.generic);
        } finally {
            this.busy = false;
        }
    }

    private async request<T>(call: Promise<ApiResult<T>>, onStale?: (data: T) => void): Promise<ApiResult<T> | null> {
        const result = await call;
        if (!this.isStale()) return result;
        if (result.ok) onStale?.(result.data);
        return null;
    }

    private invalidInput(check: Extract<Validation, { ok: false }>) {
        this.bridge.notifyError(check.message);
        if (check.tampered) this.registerFailure();
    }

    private reject(error: ApiError, track = true) {
        const failure = describeApiError(error);
        if (failure.kind === "unavailable") {
            console.error(`[auth] API error ${error.status}`, error.requestId, error.body ?? error.message);
        }
        this.bridge.notifyError(failure.message);
        if (track && failure.countsAsFlood) this.registerFailure();
    }

    private cooldownLeftSec(v: Verification) {
        return Math.max(0, Math.ceil((v.cooldownSec * 1000 - (Date.now() - v.lastSentAt)) / 1000));
    }

    onPlayerTryLogin(username: string, password: string, remember = false) {
        return this.exclusive(async () => {
            const check = validateLogin(username, password);
            if (!check.ok) return this.invalidInput(check);

            const result = await this.request(
                this.api.login({
                    username,
                    password,
                    rockstarId: this.player.rgscId,
                    ip: this.player.ip,
                    ...(remember ? { rememberMe: true, serial: this.player.serial } : {}),
                }),
                (data) => this.api.discard(data.accessToken),
            );
            if (!result) return;
            if (!result.ok) return this.reject(result.error);

            this.onLoggedIn(result.data, !remember);
        });
    }

    onPlayerTryRegister(username: string, password: string, repass: string, email: string) {
        return this.exclusive(async () => {
            const check = validateRegister({ username, password, repass, email });
            if (!check.ok) return this.invalidInput(check);

            const result = await this.request(
                this.api.register({
                    username,
                    email,
                    password,
                    rockstarId: this.player.rgscId,
                    ip: this.player.ip,
                }),
            );
            if (!result) return;
            if (!result.ok) return this.reject(result.error);

            const { id, email: sentTo, resendCooldown } = result.data;
            this.startVerification(id, sentTo, resendCooldown ?? authConfig.fallbackResendCooldownSec);
        });
    }

    onPlayerTryVerify(code: string) {
        return this.exclusive(async () => {
            const pending = this.verification;
            if (!pending) return this.bridge.notifyError(AuthText.signUpFirst);

            const check = validateVerifyCode(code);
            if (!check.ok) return this.invalidInput(check);

            const result = await this.request(this.api.verifyEmail({ accountId: pending.accountId, code }));
            if (!result) return;
            if (!result.ok) return this.reject(result.error);

            this.verification = null;
            this.armDeadline(authConfig.authTimeoutMs);
            this.bridge.verified();
        });
    }

    onPlayerTryResend() {
        return this.exclusive(async () => {
            const pending = this.verification;
            if (!pending) return this.bridge.notifyError(AuthText.signUpFirst);
            if (pending.resends >= authConfig.maxResends) return this.bridge.notifyError(AuthText.resendLimit);

            const waitSec = this.cooldownLeftSec(pending);
            if (waitSec > 0) return this.bridge.notifyError(AuthText.waitForCode(waitSec));

            const result = await this.request(this.api.resendCode({ accountId: pending.accountId }));
            if (!result) return;
            if (!result.ok) return this.reject(result.error, false);

            pending.resends += 1;
            pending.lastSentAt = Date.now();
            pending.email = result.data.email;
            pending.cooldownSec = result.data.resendCooldown ?? pending.cooldownSec;

            this.bridge.verifyRequired(pending.email, pending.cooldownSec);
        });
    }

    onPlayerTryResume(token: string) {
        return this.exclusive(async () => {
            if (!isSessionToken(token)) {
                this.bridge.clearSession();
                return this.registerFailure();
            }

            const result = await this.request(
                this.api.resume({
                    token,
                    rockstarId: this.player.rgscId,
                    serial: this.player.serial,
                    ip: this.player.ip,
                }),
                (data) => this.api.discard(data.accessToken),
            );
            if (!result) return;
            if (result.ok) return this.onLoggedIn(result.data, false);

            if (result.error.isUnauthorized) {
                this.bridge.clearSession();
                return this.registerFailure();
            }
            this.reject(result.error, false);
        });
    }

    private startVerification(accountId: string, email: string, cooldownSec: number) {
        const first = !this.verification;
        this.verification = { accountId, email, cooldownSec, lastSentAt: Date.now(), resends: 0 };

        if (first) this.armDeadline(authConfig.verifyTimeoutMs);

        this.bridge.verifyRequired(email, cooldownSec);
    }

    private onLoggedIn(result: LoginResult, forgetDevice: boolean) {
        const { account, characters,  accessToken, sessionToken } = result;

        const previous = OnlineAccounts.claim(account.id, this.player);
        if (previous) previous.kick(AuthText.loggedInElsewhere);

        this.api.bindAccessToken(this.player, accessToken);
        this.player.accountId = account.id;
        this.characters = characters;

        if (sessionToken) this.bridge.saveSession(sessionToken);
        else if (forgetDevice && authConfig.forgetStoredTokenOnPlainLogin) this.bridge.clearSession();

        this.end(AuthStatus.Success);
    }
}