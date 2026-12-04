import { beforeAll, describe, expect, it } from "vitest";
import { PasswordHasher } from "@/utils/hashing";

describe("PasswordHasher", () => {
    const hasher = new PasswordHasher();
    const password = "correct horse battery";
    let stored: string;

    beforeAll(async () => {
        stored = await hasher.hash(password);
    }, 20_000);

    it("stores the parameters, salt and hash", () => {
        expect(stored).toMatch(/^scrypt\$131072\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    });

    it("accepts the right password and rejects a wrong one", async () => {
        await expect(hasher.compare(password, stored)).resolves.toBe(true);
        await expect(hasher.compare("wrong password", stored)).resolves.toBe(false);
    }, 20_000);

    it("salts each hash differently", async () => {
        await expect(hasher.hash(password)).resolves.not.toBe(stored);
    }, 20_000);

    it("treats Unicode-equivalent passwords as equal", async () => {
        const hashed = await hasher.hash("\uFB01sh-password");

        await expect(hasher.compare("fish-password", hashed)).resolves.toBe(true);
    }, 20_000);

    it("refuses passwords over 1024 characters", async () => {
        const long = "a".repeat(1025);

        await expect(hasher.hash(long)).rejects.toThrow("Password too long");
        await expect(hasher.compare(long, stored)).resolves.toBe(false);
    });

    it.each([
        "",
        "plain-text",
        "bcrypt$1$2$3$aa$bb",
        "scrypt$x$8$1$aa$bb",
        "scrypt$131072$8$1$$bb",
        "scrypt$131072$8$1$aa$",
    ])("returns false for the malformed hash %j", async (value) => {
        await expect(hasher.compare(password, value)).resolves.toBe(false);
    });

    it("flags hashes made with other parameters for rehashing", () => {
        expect(hasher.needsRehash(stored)).toBe(false);
        expect(hasher.needsRehash(stored.replace("$131072$", "$16384$"))).toBe(true);
    });
});