import { CharacterData, CharacterDataType as T, DefaultCharacterType } from "@/shared";
import { Body } from "./Body";
import { Clothes } from "./Clothes";
import { Dna } from "./Dna";
import { Face } from "./Face";
import { Hair } from "./Hair";
import type { PartEditor } from "./PartEditor";

export type PartMap = { [K in T]: PartEditor<CharacterData[K]> };

export function createParts(defaults: DefaultCharacterType): PartMap {
    const pair = <K extends T>(type: K) => [defaults.male[type], defaults.female[type]] as const;

    return {
        [T.Dna]: new Dna(...pair(T.Dna)),
        [T.Hair]: new Hair(...pair(T.Hair)),
        [T.Face]: new Face(...pair(T.Face)),
        [T.Body]: new Body(...pair(T.Body)),
        [T.Clothes]: new Clothes(...pair(T.Clothes)),
    };
}