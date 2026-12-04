import {
    CharacterDataKeys,
    CharacterGender,
    CharacterOptions as O,
    OVERLAY_MAX,
    PARENT_IDS,
} from "@/shared";
import { FACE_KEYS, OVERLAY_KEYS, type CreateCharacterBody, type FaceKey } from "../schema";
import {
    bad,
    int,
    isRecord,
    issuesOf,
    ok,
    oneOf,
    range,
    readNumbers,
    type NumberRule,
    type Parsed,
} from "./rules";

const mix = range(0, 1);
const slider = range(-1, 1);

export const parseDna = (raw: unknown): Parsed<CreateCharacterBody["dna"]> =>
    readNumbers("dna", raw, {
        shapeFirstId: oneOf(PARENT_IDS.father),
        shapeSecondId: oneOf(PARENT_IDS.mother),
        skinFirstId: oneOf(PARENT_IDS.father),
        skinSecondId: oneOf(PARENT_IDS.mother),
        shapeMix: mix,
        skinMix: mix,
    });

export const parseHair = (raw: unknown, g: CharacterGender): Parsed<CreateCharacterBody["hair"]> =>
    readNumbers("hair", raw, {
        hairStyle: oneOf(O[CharacterDataKeys.hairStyle][g]),
        hairColor: oneOf(O[CharacterDataKeys.hairColor]),
        browsStyle: oneOf(O[CharacterDataKeys.browsStyle]),
        browsColor: oneOf(O[CharacterDataKeys.browsColor]),
        facialHair: oneOf(O[CharacterDataKeys.facialHair][g]),
        facialColor: oneOf(O[CharacterDataKeys.facialColor]),
    });

const FACE_SPEC = Object.fromEntries(
    FACE_KEYS.map((key) => [key, slider]),
) as Record<FaceKey, NumberRule>;

export const parseFace = (raw: unknown): Parsed<CreateCharacterBody["face"]> =>
    readNumbers("face", raw, FACE_SPEC);

export function parseBody(raw: unknown): Parsed<CreateCharacterBody["body"]> {
    if (!isRecord(raw)) return bad("body: expected an object");

    const body = {} as CreateCharacterBody["body"];
    const issues: string[] = [];

    for (const key of OVERLAY_KEYS) {
        const overlay = readNumbers(`body.${key}`, raw[key], {
            value: int(-1, OVERLAY_MAX[key]),
            saturation: range(0, 1),
        });
        if (overlay.ok) body[key] = overlay.value;
        else issues.push(...overlay.issues);
    }

    return issues.length > 0 ? bad(...issues) : ok(body);
}

export function parseClothes(raw: unknown, g: CharacterGender): Parsed<CreateCharacterBody["clothes"]> {
    if (!isRecord(raw)) return bad("clothes: expected an object");

    const tops = O[CharacterDataKeys.topData].top[g];
    const torsos = O[CharacterDataKeys.topData].torso[g];

    const topData = readNumbers("clothes.topData", raw.topData, { top: oneOf(tops) });
    const rest = readNumbers("clothes", raw, {
        legs: oneOf(O[CharacterDataKeys.legs][g]),
        shoes: oneOf(O[CharacterDataKeys.shoes][g]),
    });
    if (!topData.ok || !rest.ok) return bad(...issuesOf(topData, rest));

    const { top } = topData.value;
    return ok({
        topData: { top, torso: torsos[tops.indexOf(top)] },
        legs: rest.value.legs,
        shoes: rest.value.shoes,
    });
}