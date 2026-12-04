export const AuthClientEvents = {
    Preset: "auth:clientpreset",
    Success: "auth:success",
    VerifyRequired: "auth:verifyRequired",
    Verified: "auth:verified",
    SaveSession: "auth:saveSession",
    ClearSession: "auth:clearSession",
} as const;

export const AuthServerEvents = {
    StartSession: "auth:startsession",
} as const;