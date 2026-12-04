import { api, attempt, type ApiError } from "@/utils";
import type {
    LoginBody,
    LoginResult,
    RegisterBody,
    RegisteredAccount,
    ResendBody,
    ResendResult,
    ResumeBody,
    VerifyBody,
} from "./types";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export const AuthApi = {
    login: (body: LoginBody): Promise<ApiResult<LoginResult>> =>
        attempt(api.post<LoginResult, LoginBody>("/auth/login", body)),

    resume: (body: ResumeBody): Promise<ApiResult<LoginResult>> =>
        attempt(api.post<LoginResult, ResumeBody>("/auth/session/resume", body)),

    register: (body: RegisterBody): Promise<ApiResult<RegisteredAccount>> =>
        attempt(api.post<RegisteredAccount, RegisterBody>("/auth/register", body)),

    verifyEmail: (body: VerifyBody): Promise<ApiResult<boolean>> =>
        attempt(api.post<boolean, VerifyBody>("/auth/verify-email", body)),

    resendCode: (body: ResendBody): Promise<ApiResult<ResendResult>> =>
        attempt(api.post<ResendResult, ResendBody>("/auth/resend-code", body)),
    discard(accessToken: string): void {
        api.post("/auth/logout", undefined, { token: accessToken }).catch(() => { });
    },
    bindAccessToken(player: PlayerMp, accessToken: string): void {
        api.setToken(player, accessToken);
    },
};

export type AuthApiPort = typeof AuthApi;