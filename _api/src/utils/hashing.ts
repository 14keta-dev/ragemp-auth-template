import { Injectable } from "@nestjs/common";
import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt) as (
    password: string,
    salt: Buffer,
    keylen: number,
    options: { N: number; r: number; p: number; maxmem: number }
) => Promise<Buffer>;

const PARAMS = { N: 131072, r: 8, p: 1 };
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const MAX_PASSWORD_LENGTH = 1024;

const derive = (pw: string, salt: Buffer, N: number, r: number, p: number, len: number) =>
    scryptAsync(pw.normalize("NFKC"), salt, len, { N, r, p, maxmem: 128 * N * r * 2 });

@Injectable()
export class PasswordHasher {
    async hash(password: string): Promise<string> {
        if (password.length > MAX_PASSWORD_LENGTH) throw new Error("Password too long");
        const salt = randomBytes(SALT_LENGTH);
        const { N, r, p } = PARAMS;
        const derived = await derive(password, salt, N, r, p, KEY_LENGTH);
        return `scrypt$${N}$${r}$${p}$${salt.toString("hex")}$${derived.toString("hex")}`;
    }

    async compare(password: string, stored: string): Promise<boolean> {
        if (password.length > MAX_PASSWORD_LENGTH) return false;
        const parts = stored.split("$");
        if (parts.length !== 6 || parts[0] !== "scrypt") return false;

        const [, Ns, rs, ps, saltHex, hashHex] = parts;
        const N = Number(Ns), r = Number(rs), p = Number(ps);
        if (![N, r, p].every(Number.isInteger)) return false;

        const salt = Buffer.from(saltHex, "hex");
        const expected = Buffer.from(hashHex, "hex");
        if (salt.length === 0 || expected.length === 0) return false;

        const actual = await derive(password, salt, N, r, p, expected.length);
        return timingSafeEqual(expected, actual);
    }

    needsRehash(stored: string): boolean {
        const [, N, r, p] = stored.split("$");
        return Number(N) !== PARAMS.N || Number(r) !== PARAMS.r || Number(p) !== PARAMS.p;
    }
}