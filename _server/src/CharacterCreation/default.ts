import {
    CharacterDataKeys as K,
    CharacterDataType as T,
    CharacterGender,
    CharacterOptions as O,
    DEFAULT_PARENT_IDS,
    FACE_KEYS,
    OVERLAY_KEYS,
    type CharacterData,
    type DefaultCharacterType,
} from "@/shared";

const FACE_DEFAULTS = Object.fromEntries(
    FACE_KEYS.map((key) => [key, 0]),
) as CharacterData[T.Face];

const bodyDefaults = () => Object.fromEntries(
    OVERLAY_KEYS.map((key) => [key, { value: -1, saturation: 1 }]),
) as CharacterData[T.Body];

const defaultCharacter = (g: CharacterGender): CharacterData => ({
    [T.Dna]: {
        shapeFirstId: DEFAULT_PARENT_IDS.father,
        shapeSecondId: DEFAULT_PARENT_IDS.mother,
        skinFirstId: DEFAULT_PARENT_IDS.father,
        skinSecondId: DEFAULT_PARENT_IDS.mother,
        shapeMix: 0.5,
        skinMix: 0.5,
    },
    [T.Hair]: {
        hairStyle: O[K.hairStyle][g][0],
        hairColor: O[K.hairColor][0],
        browsStyle: O[K.browsStyle][0],
        browsColor: O[K.browsColor][0],
        facialHair: O[K.facialHair][g][0],
        facialColor: O[K.facialColor][0],
    },
    [T.Face]: { ...FACE_DEFAULTS },
    [T.Body]: bodyDefaults(),
    [T.Clothes]: {
        topData: {
            top: O[K.topData].top[g][0],
            torso: O[K.topData].torso[g][0],
        },
        legs: O[K.legs][g][0],
        shoes: O[K.shoes][g][0],
    },
});

const DEFAULTS_JSON = JSON.stringify({
    male: defaultCharacter(CharacterGender.Male),
    female: defaultCharacter(CharacterGender.Female),
} satisfies DefaultCharacterType);

export const getDefaultCharacterJson = () => DEFAULTS_JSON;