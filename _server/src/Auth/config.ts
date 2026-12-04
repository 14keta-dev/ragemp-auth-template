const seconds = (n: number) => n * 1_000;
const minutes = (n: number) => n * 60_000;

export const authConfig = Object.freeze({
    authTimeoutMs: minutes(10),
    verifyTimeoutMs: minutes(20),
    maxFailedAttempts: 10,
    maxResends: 5,
    fallbackResendCooldownSec: 60,
    showMinIntervalMs: seconds(1),
    maxShowsPerSession: 20,
    kickDelayMs: seconds(5),
    maxPayloadChars: 1024,
    //!rememberMe removes acess tokens
    forgetStoredTokenOnPlainLogin: true,
});