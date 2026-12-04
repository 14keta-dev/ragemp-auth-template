type AuthValidationRegExp = {
    Length?: RegExp;
    AllowedChars: RegExp;
};

type ValidationRegExps = {
    usernameRegExps: AuthValidationRegExp;
    passwordRegExps: AuthValidationRegExp;
    mailRegExps: AuthValidationRegExp;
    promocodeRegExps: AuthValidationRegExp;
};

export const AuthValidationRegExps: ValidationRegExps = {
    usernameRegExps: {
        Length: /^.{3,25}$/,
        AllowedChars: /^[a-z0-9]+$/i,
    },
    passwordRegExps: {
        Length: /^.{6,18}$/,
        AllowedChars: /^[a-z0-9.,!?@#$%^&*()_\-+={}\[\]/\\;:]+$/i,
    },
    mailRegExps: {
        AllowedChars: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    },
    promocodeRegExps: {
        AllowedChars: /^[a-z0-9]{6,15}$/,
    },
};