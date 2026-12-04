export const AppRoute = {
    Hidden: "/",
    Auth: "/auth",
    AuthVerify: "/auth/verify",
    CharacterSelect: "/character-select",
    CharacterCreate: "/character-create",
    SpawnSelect: "/spawn-select"
} as const;

export type AppRoutePath = (typeof AppRoute)[keyof typeof AppRoute];

export const CEF_NAVIGATE_EVENT = "cef:navigateTo";