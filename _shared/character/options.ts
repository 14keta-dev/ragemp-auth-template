import { CharacterDataKeys as K } from "./dataType";
import { CharacterGender as G } from "./gender";

type GenderOptions = Record<G, number[]>

export type CharacterOptionsType = {
    [K.hairStyle]: GenderOptions
    [K.hairColor]: number[]
    [K.browsStyle]: number[]
    [K.browsColor]: number[]
    [K.facialHair]: GenderOptions
    [K.facialColor]: number[]
    [K.topData]: {
        top: GenderOptions
        torso: GenderOptions
    }
    [K.legs]: GenderOptions
    [K.shoes]: GenderOptions
}

const hairColors = [0, 5, 14, 61, 62];

export const CharacterOptions: CharacterOptionsType = {
    [K.hairStyle]: { [G.Male]: [1, 15, 70], [G.Female]: [1, 14, 36] },
    [K.hairColor]: hairColors,
    [K.browsStyle]: [0, 6, 9],
    [K.browsColor]: hairColors,
    [K.facialHair]: { [G.Male]: [-1, 0, 1, 2], [G.Female]: [-1] },
    [K.facialColor]: hairColors,
    [K.topData]: {
        top: { [G.Male]: [15, 14, 9, 17], [G.Female]: [15, 23, 395, 5] },
        torso: { [G.Male]: [15, 1, 0, 5], [G.Female]: [15, 0, 0, 4] },
    },
    [K.legs]: { [G.Male]: [14, 7, 0], [G.Female]: [1, 4, 8] },
    [K.shoes]: { [G.Male]: [1, 5, 6], [G.Female]: [3, 5, 0] },
}

export const CHARACTER_AGE = { min: 18, max: 100 } as const;

export const CHARACTER_NAME = { min: 3, max: 20, pattern: /^\p{L}+$/u } as const;

export const OVERLAY_MAX = {
    ageing: 14,
    blemishes: 23,
    bodyBlemishes: 11,
    sunDamage: 10,
    moles: 17,
} as const;

const range = (n: number, from = 0) => Array.from({ length: n }, (_, i) => i + from);

export const PARENT_IDS = {
    father: [...range(21), 42, 43, 44],
    mother: [...range(21, 21), 45],
};

export const DEFAULT_PARENT_IDS = {
    father: PARENT_IDS.father[0],
    mother: PARENT_IDS.mother[0],
};