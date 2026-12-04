import { CHARACTER_AGE, CHARACTER_NAME, CharacterDataType, CharacterGender } from "@/shared";
import { messages } from "../messages";
import type { CharacterSaveInput, CreateCharacterBody } from "../schema";
import { int, isRecord, issuesOf, preview } from "./rules";
import { parseBody, parseClothes, parseDna, parseFace, parseHair } from "./sections";

export type CharacterSaveResult =
    | { ok: true; value: CreateCharacterBody }
    | { ok: false; error: string; issues: string[] };

const ageRule = int(CHARACTER_AGE.min, CHARACTER_AGE.max);

const isGender = (v: unknown): v is CharacterGender =>
    v === CharacterGender.Male || v === CharacterGender.Female;

function parseName(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const name = value.trim();
    const { min, max, pattern } = CHARACTER_NAME;
    return name.length >= min && name.length <= max && pattern.test(name) ? name : null;
}

export function validateCharacterSave(input: CharacterSaveInput): CharacterSaveResult {
    const { firstName, lastName, age, gender, data } = input;
    const reject = (error: string, ...issues: string[]): CharacterSaveResult => ({
        ok: false,
        error,
        issues,
    });

    const name = parseName(firstName);
    if (!name) return reject(messages.firstName, `firstName=${preview(firstName)}`);

    const surname = parseName(lastName);
    if (!surname) return reject(messages.lastName, `lastName=${preview(lastName)}`);

    if (!ageRule.test(age)) return reject(messages.age, `age=${preview(age)}`);
    if (!isGender(gender)) return reject(messages.gender, `gender=${preview(gender)}`);
    if (!isRecord(data)) {
        return reject(messages.appearance, `data: expected an object, got ${preview(data)}`);
    }

    const dna = parseDna(data[CharacterDataType.Dna]);
    const hair = parseHair(data[CharacterDataType.Hair], gender);
    const face = parseFace(data[CharacterDataType.Face]);
    const body = parseBody(data[CharacterDataType.Body]);
    const clothes = parseClothes(data[CharacterDataType.Clothes], gender);

    if (!dna.ok || !hair.ok || !face.ok || !body.ok || !clothes.ok) {
        return reject(messages.appearance, ...issuesOf(dna, hair, face, body, clothes));
    }

    return {
        ok: true,
        value: {
            name,
            surname,
            age,
            sex: gender === CharacterGender.Male ? "male" : "female",
            dna: dna.value,
            hair: hair.value,
            face: face.value,
            body: body.value,
            clothes: clothes.value,
        },
    };
}