import type { ApiCharacter } from "@/shared";

export type LoginBody = {
    username: string;
    password: string;
    rockstarId: string;
    ip: string;
    rememberMe?: boolean;
    serial?: string;
};

export type ResumeBody = { token: string; rockstarId: string; serial: string; ip: string };
export type RegisterBody = { username: string; email: string; password: string; rockstarId: string; ip: string };
export type VerifyBody = { accountId: string; code: string };
export type ResendBody = { accountId: string };

export type LoginResult = {
    account: { id: string; username: string };
    characters: ApiCharacter[];
    sessionToken?: string;
    accessToken: string;
};

export type RegisteredAccount = { id: string; username: string; email: string; resendCooldown?: number };
export type ResendResult = { email: string; resendCooldown?: number };