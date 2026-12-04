
export const ALLOWED_DOMAINS = [
    "gmail.com",
    "outlook.com",
    "hotmail.com",
    "yahoo.com",
    "icloud.com",
    "live.com",
    "msn.com",
    "proton.me",
    "protonmail.com",
    "aol.com",
    "mail.com",
    "gmx.com",
    "gmx.de",
    "web.de",
    "yandex.com",
    "yandex.ru",
    "me.com",
    "hey.com",
    "fastmail.com",
    "tutanota.com",
];

export const ALLOWED_DOMAIN_REGEX = new RegExp(
    `@(${ALLOWED_DOMAINS.map((d) => d.replace(/\./g, "\\.")).join("|")})$`,
    "i",
);