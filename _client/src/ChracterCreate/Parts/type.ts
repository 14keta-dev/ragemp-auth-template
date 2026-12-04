import type { CharacterData, CharacterDataType } from "@/shared";

export type PartData<K extends CharacterDataType> = CharacterData[K];
export type DnaType = PartData<CharacterDataType.Dna>;
export type FaceType = PartData<CharacterDataType.Face>;
export type BodyType = PartData<CharacterDataType.Body>;
export type ClothesType = PartData<CharacterDataType.Clothes>;
export type HairType = PartData<CharacterDataType.Hair>;