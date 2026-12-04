
import { DNA_KEYS, FACE_KEYS, HAIR_KEYS, OVERLAY_KEYS, type CharacterData, CharacterDataType as T, } from "./dataType";
import { CharacterGender } from "./gender";
import type { CharacterSelectorDataType } from "./types";

type Flat =
    | typeof DNA_KEYS[number]
    | typeof HAIR_KEYS[number]
    | typeof FACE_KEYS[number]
    | `${typeof OVERLAY_KEYS[number]}${"Value" | "Saturation"}`
    | "top" | "torso" | "legs" | "shoes";

export type ApiAppearance = Record<Flat, number> & {
    name: string; surname: string; sex: "male" | "female";
};

export type ApiPosition = { x: number; y: number; z: number; heading: number };

export type ApiCharacter = {
    id: number; accountId: string; slot: number; level: number;
    cashBalance: string; bankBalance: string;
    health: number; armor: number;
    position: ApiPosition;
    appearance: ApiAppearance;
};

const pick = <K extends Flat>(a: ApiAppearance, keys: readonly K[]) =>
    Object.fromEntries(keys.map((k) => [k, a[k]])) as Record<K, number>;

const toCharacterData = (a: ApiAppearance): CharacterData => ({
    [T.Dna]: pick(a, DNA_KEYS),
    [T.Hair]: pick(a, HAIR_KEYS),
    [T.Face]: pick(a, FACE_KEYS),
    [T.Body]: Object.fromEntries(
        OVERLAY_KEYS.map((k) => [k, { value: a[`${k}Value`], saturation: a[`${k}Saturation`] }]),
    ) as CharacterData[T.Body],
    [T.Clothes]: { topData: { top: a.top, torso: a.torso }, legs: a.legs, shoes: a.shoes },
});

export const toSelectorData = (characters: ApiCharacter[]): CharacterSelectorDataType[] =>
    characters.map(({ id, slot, level, cashBalance, bankBalance, appearance: a }) => ({
        characterId: id, slot, level,
        sex: a.sex === "male" ? CharacterGender.Male : CharacterGender.Female,
        name: a.name, surname: a.surname,
        cash: Number(cashBalance), bank: Number(bankBalance),
        character: toCharacterData(a),
    }));