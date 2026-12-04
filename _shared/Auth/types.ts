export type AuthScreen = "login" | "signUp";

export type AuthRouteState = { verified?: boolean; screen?: AuthScreen } | null;

export type AuthVerifyRouteState = { email: string; cooldown: number };