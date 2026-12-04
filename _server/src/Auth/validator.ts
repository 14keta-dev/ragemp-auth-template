import { AuthRules } from "@/shared/Auth/rules";
import { AuthText } from "./messages";

export type Validation =
    | { ok: true }
    | {
        ok: false;
        message: string;
        tampered: boolean;
    };

const OK: Validation = { ok: true };
const reject = (message: string, tampered = false): Validation => ({ ok: false, message, tampered });
const inRange = (value: string, rule: { min: number; max: number }) =>
    value.length >= rule.min && value.length <= rule.max;

export const isSessionToken = (token: string) => AuthRules.sessionToken.pattern.test(token);

/** Login never checks the creation rules, only "not empty" and the max lengths. */
export function validateLogin(username: string, password: string): Validation {
    if (!username || !password) return reject(AuthText.enterCredentials);
    if (username.length > AuthRules.username.max || password.length > AuthRules.password.max) {
        return reject(AuthText.invalidCredentials, true);
    }
    return OK;
}

export function validateRegister(input: {
    username: string;
    password: string;
    repass: string;
    email: string;
}): Validation {
    const { username, password, repass, email } = input;

    if (!username || !password || !email) return reject(AuthText.fillAllFields);
    if (password !== repass) return reject(AuthText.passwordsDontMatch);

    const valid =
        inRange(username, AuthRules.username) &&
        AuthRules.username.pattern.test(username) &&
        inRange(password, AuthRules.password) &&
        email.length <= AuthRules.email.max &&
        AuthRules.email.pattern.test(email);

    return valid ? OK : reject(AuthText.invalidRegistration, true);
}

export function validateVerifyCode(code: string): Validation {
    return AuthRules.verifyCode.pattern.test(code) ? OK : reject(AuthText.invalidCode, true);
}