import {
    CharacterDataKeys,
    CharacterDataType,
    CharacterGender,
    CharacterOptions,
    CHARACTER_AGE,
    CHARACTER_NAME,
    OVERLAY_MAX,
    PARENT_IDS,
} from "@/shared";

const FACE_KEYS = [
    "noseWidth", "noseHeight", "noseLength", "noseBridge", "noseTip", "noseBridgeShift",
    "browHeight", "browWidth", "jawWidth", "jawHeight",
    "chinLength", "chinPosition", "chinWidth", "chinShape",
    "lips", "cheeksWidth", "cheekboneHeight", "cheekboneWidth", "eyes",
] as const;

type FaceKey = (typeof FACE_KEYS)[number];
type OverlayKey = keyof typeof OVERLAY_MAX;
const OVERLAY_KEYS = Object.keys(OVERLAY_MAX) as OverlayKey[];

export type CreateCharacterBody = {
    name: string;
    surname: string;
    age: number;
    sex: "male" | "female";
    dna: {
        shapeFirstId: number;
        shapeSecondId: number;
        skinFirstId: number;
        skinSecondId: number;
        shapeMix: number;
        skinMix: number;
    };
    hair: {
        hairStyle: number;
        hairColor: number;
        browsStyle: number;
        browsColor: number;
        facialHair: number;
        facialColor: number;
    };
    face: Record<FaceKey, number>;
    body: Record<OverlayKey, { value: number; saturation: number }>;
    clothes: { topData: { top: number; torso: number }; legs: number; shoes: number };
};

export type CharacterSaveInput = {
    firstName: unknown;
    lastName: unknown;
    age: unknown;
    gender: unknown;
    data: unknown;
};

export type BuildResult = { ok: true; value: CreateCharacterBody } | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });

const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

const inRange = (v: unknown, min: number, max: number): v is number =>
    typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

const intInRange = (v: unknown, min: number, max: number): v is number =>
    inRange(v, min, max) && Number.isInteger(v);

const oneOf = (list: readonly number[], v: unknown): v is number =>
    typeof v === "number" && list.includes(v);

const reject = (section: string, raw: unknown, details?: string) => {
    let dump: string;
    try {
        dump = JSON.stringify(raw);
    } catch {
        dump = String(raw);
    }
    console.warn(`[characterEditor] rejected ${section}${details ? ` (${details})` : ""}: ${dump}`);
};

function parseName(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const name = value.trim();
    const { min, max, pattern } = CHARACTER_NAME;
    return name.length >= min && name.length <= max && pattern.test(name) ? name : null;
}

function parseDna(raw: unknown): CreateCharacterBody["dna"] | null {
    if (!isRecord(raw)) {
        reject("dna", raw, "not an object");
        return null;
    }
    const { shapeFirstId, shapeSecondId, skinFirstId, skinSecondId, shapeMix, skinMix } = raw;

    const bad: string[] = [];
    if (!oneOf(PARENT_IDS.father, shapeFirstId)) bad.push(`shapeFirstId=${String(shapeFirstId)} not a father id`);
    if (!oneOf(PARENT_IDS.father, skinFirstId)) bad.push(`skinFirstId=${String(skinFirstId)} not a father id`);
    if (!oneOf(PARENT_IDS.mother, shapeSecondId)) bad.push(`shapeSecondId=${String(shapeSecondId)} not a mother id`);
    if (!oneOf(PARENT_IDS.mother, skinSecondId)) bad.push(`skinSecondId=${String(skinSecondId)} not a mother id`);
    if (!inRange(shapeMix, 0, 1)) bad.push(`shapeMix=${String(shapeMix)} not in 0..1`);
    if (!inRange(skinMix, 0, 1)) bad.push(`skinMix=${String(skinMix)} not in 0..1`);

    if (bad.length > 0) {
        reject("dna", raw, bad.join("; "));
        return null;
    }

    return {
        shapeFirstId: shapeFirstId as number,
        shapeSecondId: shapeSecondId as number,
        skinFirstId: skinFirstId as number,
        skinSecondId: skinSecondId as number,
        shapeMix: shapeMix as number,
        skinMix: skinMix as number,
    };
}

function parseHair(raw: unknown, g: CharacterGender): CreateCharacterBody["hair"] | null {
    if (!isRecord(raw)) return null;
    const { hairStyle, hairColor, browsStyle, browsColor, facialHair, facialColor } = raw;
    const O = CharacterOptions;

    if (
        !oneOf(O[CharacterDataKeys.hairStyle][g], hairStyle) ||
        !oneOf(O[CharacterDataKeys.hairColor], hairColor) ||
        !oneOf(O[CharacterDataKeys.browsStyle], browsStyle) ||
        !oneOf(O[CharacterDataKeys.browsColor], browsColor) ||
        !oneOf(O[CharacterDataKeys.facialHair][g], facialHair) ||
        !oneOf(O[CharacterDataKeys.facialColor], facialColor)
    ) {
        return null;
    }

    return { hairStyle, hairColor, browsStyle, browsColor, facialHair, facialColor };
}

function parseFace(raw: unknown): CreateCharacterBody["face"] | null {
    if (!isRecord(raw)) return null;

    const face = {} as CreateCharacterBody["face"];
    for (const key of FACE_KEYS) {
        const value = raw[key];
        if (!inRange(value, -1, 1)) return null;
        face[key] = value;
    }
    return face;
}

function parseBody(raw: unknown): CreateCharacterBody["body"] | null {
    if (!isRecord(raw)) return null;

    const body = {} as CreateCharacterBody["body"];
    for (const key of OVERLAY_KEYS) {
        const overlay = raw[key];
        if (!isRecord(overlay)) return null;

        const { value, saturation } = overlay;
        if (!intInRange(value, -1, OVERLAY_MAX[key]) || !inRange(saturation, 0, 1)) return null;

        body[key] = { value, saturation };
    }
    return body;
}

function parseClothes(raw: unknown, g: CharacterGender): CreateCharacterBody["clothes"] | null {
    if (!isRecord(raw)) return null;
    const { topData, legs, shoes } = raw;
    if (!isRecord(topData)) return null;
    const { top } = topData;

    const tops = CharacterOptions[CharacterDataKeys.topData].top[g];
    const torsos = CharacterOptions[CharacterDataKeys.topData].torso[g];
    const index = typeof top === "number" ? tops.indexOf(top) : -1;

    if (
        index < 0 ||
        !oneOf(CharacterOptions[CharacterDataKeys.legs][g], legs) ||
        !oneOf(CharacterOptions[CharacterDataKeys.shoes][g], shoes)
    ) {
        return null;
    }

    return { topData: { top: tops[index], torso: torsos[index] }, legs, shoes };
}

export function buildCreateCharacterBody(input: CharacterSaveInput): BuildResult {
    const { firstName, lastName, age, gender, data } = input;

    const name = parseName(firstName);
    if (!name) return fail(`First name must be ${CHARACTER_NAME.min}-${CHARACTER_NAME.max} letters`);

    const surname = parseName(lastName);
    if (!surname) return fail(`Last name must be ${CHARACTER_NAME.min}-${CHARACTER_NAME.max} letters`);

    if (!intInRange(age, CHARACTER_AGE.min, CHARACTER_AGE.max)) {
        return fail(`Age must be ${CHARACTER_AGE.min}-${CHARACTER_AGE.max}`);
    }

    const g = gender === CharacterGender.Male || gender === CharacterGender.Female ? gender : null;
    if (g === null) return fail("Choose gender");

    if (!isRecord(data)) {
        reject("data", data, `typeof ${typeof data}`);
        return fail("Appearance data is missing");
    }

    console.warn("[characterEditor] data keys:", Object.keys(data));
    console.warn("[characterEditor] data raw:", JSON.stringify(data).slice(0, 600));

    const dna = parseDna(data[CharacterDataType.Dna]);
    if (!dna) return fail("Invalid DNA data");

    const hair = parseHair(data[CharacterDataType.Hair], g);
    if (!hair) {
        reject("hair", data[CharacterDataType.Hair], `gender ${g}`);
        return fail("Invalid hair data");
    }

    const face = parseFace(data[CharacterDataType.Face]);
    if (!face) {
        reject("face", data[CharacterDataType.Face]);
        return fail("Invalid face data");
    }

    const body = parseBody(data[CharacterDataType.Body]);
    if (!body) {
        reject("body", data[CharacterDataType.Body]);
        return fail("Invalid skin data");
    }

    const clothes = parseClothes(data[CharacterDataType.Clothes], g);
    if (!clothes) {
        reject("clothes", data[CharacterDataType.Clothes], `gender ${g}`);
        return fail("Invalid clothes data");
    }

    return {
        ok: true,
        value: {
            name,
            surname,
            age,
            sex: g === CharacterGender.Male ? "male" : "female",
            dna,
            hair,
            face,
            body,
            clothes,
        },
    };
}