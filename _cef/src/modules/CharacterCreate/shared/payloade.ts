import {
    CharacterDataKeys,
    CharacterDataType,
    CharacterGender,
    CharacterOptions,
    PARENT_IDS,
    type CharacterData,
} from "@shared";
import { FACE_CONTROLS, SKIN_OVERLAYS, OPTION_COUNT, type CharacterFormData } from "./form";

const K = (name: keyof typeof CharacterDataKeys) => CharacterDataKeys[name];
const pick = (list: number[], i: number) => list[Math.min(i, list.length - 1)];

export const buildDna = (v: CharacterFormData): CharacterData[CharacterDataType.Dna] => ({
    [CharacterDataKeys.shapeFirstId]: v.shapeFirstId,
    [CharacterDataKeys.shapeSecondId]: v.shapeSecondId,
    [CharacterDataKeys.skinFirstId]: v.skinFirstId,
    [CharacterDataKeys.skinSecondId]: v.skinSecondId,
    [CharacterDataKeys.shapeMix]: v.shapeMix,
    [CharacterDataKeys.skinMix]: v.skinMix,
});

export const buildFace = (v: CharacterFormData) =>
    Object.fromEntries(
        FACE_CONTROLS.map((c) => [K(c.name), c.invert ? -v[c.name] : v[c.name]]),
    ) as CharacterData[CharacterDataType.Face];

export const buildSkin = (v: CharacterFormData) =>
    Object.fromEntries(
        SKIN_OVERLAYS.map(({ name }) => [K(name), { value: v[name].value, saturation: v[name].saturation }]),
    ) as CharacterData[CharacterDataType.Body];

export const buildHair = (v: CharacterFormData): CharacterData[CharacterDataType.Hair] => {
    const g = v.gender;
    return {
        [CharacterDataKeys.hairStyle]: pick(CharacterOptions[CharacterDataKeys.hairStyle][g], v.hairStyle),
        [CharacterDataKeys.hairColor]: pick(CharacterOptions[CharacterDataKeys.hairColor], v.hairColor),
        [CharacterDataKeys.browsStyle]: pick(CharacterOptions[CharacterDataKeys.browsStyle], v.browsStyle),
        [CharacterDataKeys.browsColor]: pick(CharacterOptions[CharacterDataKeys.browsColor], v.browsColor),
        [CharacterDataKeys.facialHair]: pick(CharacterOptions[CharacterDataKeys.facialHair][g], v.facialHair),
        [CharacterDataKeys.facialColor]: pick(CharacterOptions[CharacterDataKeys.facialColor], v.facialColor),
    };
};

export const buildClothes = (v: CharacterFormData): CharacterData[CharacterDataType.Clothes] => {
    const g = v.gender;
    const topData = CharacterOptions[CharacterDataKeys.topData];
    return {
        [CharacterDataKeys.topData]: {
            top: pick(topData.top[g], v.top),
            torso: pick(topData.torso[g], v.top), // torso follows the top
        },
        [CharacterDataKeys.legs]: pick(CharacterOptions[CharacterDataKeys.legs][g], v.legs),
        [CharacterDataKeys.shoes]: pick(CharacterOptions[CharacterDataKeys.shoes][g], v.shoes),
    };
};


const int = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const float = (min: number, max: number) => Math.round((Math.random() * (max - min) + min) * 100) / 100;
const oneOf = <T,>(list: T[]) => list[int(0, list.length - 1)];

export const randomDna = (): Partial<CharacterFormData> => {
    const father = oneOf(PARENT_IDS.father);
    const mother = oneOf(PARENT_IDS.mother);
    return {
        shapeFirstId: father,
        skinFirstId: father,
        shapeSecondId: mother,
        skinSecondId: mother,
        shapeMix: float(0, 1),
        skinMix: float(0, 1),
    };
};

export const randomFace = (): Partial<CharacterFormData> =>
    Object.fromEntries(FACE_CONTROLS.map((c) => [c.name, float(-1, 1)]));

export const randomSkin = (): Partial<CharacterFormData> =>
    Object.fromEntries(
        SKIN_OVERLAYS.map(({ name, max }) => [name, { value: int(-1, max), saturation: float(0, 1) }]),
    );

export const randomHair = (gender: CharacterGender): Partial<CharacterFormData> => ({
    hairStyle: int(0, CharacterOptions[CharacterDataKeys.hairStyle][gender].length - 1),
    hairColor: int(0, OPTION_COUNT.hairColor - 1),
    browsStyle: int(0, OPTION_COUNT.browsStyle - 1),
    browsColor: int(0, OPTION_COUNT.browsColor - 1),
    facialHair: int(0, CharacterOptions[CharacterDataKeys.facialHair][gender].length - 1),
    facialColor: int(0, OPTION_COUNT.facialColor - 1),
});

export const randomClothes = (): Partial<CharacterFormData> => ({
    top: int(0, OPTION_COUNT.top - 1),
    legs: int(0, OPTION_COUNT.legs - 1),
    shoes: int(0, OPTION_COUNT.shoes - 1),
});