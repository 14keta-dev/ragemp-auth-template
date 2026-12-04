import type { CharacterData } from "./dataType";
import type { CharacterGender } from "./gender";

export type CharacterSelectorDataType = {
    characterId: number;
    slot: number;
    level: number;
    sex: CharacterGender;
    name: string;
    surname: string;
    cash: number;
    bank: number;
    character: CharacterData;
};