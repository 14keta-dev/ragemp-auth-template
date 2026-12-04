export const AuthRules = {
    username: { min: 3, max: 32, pattern: /^[A-Za-z0-9_]+$/ },
    password: { min: 8, max: 72 },
    email: { max: 255, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/ },
    verifyCode: { length: 6, pattern: /^\d{6}$/ },
    sessionToken: { pattern: /^[a-f0-9]{64}$/ },
} as const;