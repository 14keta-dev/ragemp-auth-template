function formatDuration(ms: number) {
    const min = Math.ceil(ms / 60_000);
    if (min < 60) return `${min} min`;
    const hours = Math.ceil(min / 60);
    if (hours < 48) return `${hours} h`;
    return `${Math.ceil(hours / 24)} days`;
}

export const AuthText = {
    errorLabel: "Error",
    generic: "Something went wrong",
    timeout: "Auth session timed out",
    tooManyAttempts: "Too many failed attempts, you were kicked",
    kickReason: "bad login",
    kickReasonError: "login error",
    loggedInElsewhere: "Logged in from another client",
    enterCredentials: "Enter username and password",
    fillAllFields: "Fill in all fields",
    passwordsDontMatch: "Passwords don't match",
    invalidCredentials: "Invalid username or password",
    invalidRegistration: "Invalid username, password or email",
    invalidCode: "Invalid verification code",
    signUpFirst: "Sign up first to get a verification code",
    resendLimit: "Resend limit reached, sign up again",
    suspendedPermanent: "Your account is suspended",
    rateLimited: "Too many requests, wait a moment",
    waitAndRetry: (sec: number) => `Please wait ${sec}s and try again`,
    waitForCode: (sec: number) => `Please wait ${sec}s before requesting another code`,
    suspendedFor: (ms: number) => `Your account is suspended for ${formatDuration(ms)}`,
} as const;