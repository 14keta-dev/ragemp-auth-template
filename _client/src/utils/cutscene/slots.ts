import { CharacterData, CharacterDataKeys as K, CharacterDataType, CharacterGender } from "@/shared";

type FaceData = CharacterData[CharacterDataType.Face];
type BodyData = CharacterData[CharacterDataType.Body];

export enum HeadOverlay {
    Blemishes = 0,
    FacialHair = 1,
    Eyebrows = 2,
    Ageing = 3,
    SunDamage = 7,
    Moles = 9,
    BodyBlemishes = 11,
}

export enum ComponentSlot {
    Hair = 2,
    Torso = 3,
    Legs = 4,
    Shoes = 6,
    Undershirt = 8,
    Top = 11,
}

export const BLANK_UNDERSHIRT: Record<CharacterGender, number> = {
    [CharacterGender.Male]: 15,
    [CharacterGender.Female]: 14,
};

export const FACE_FEATURE_SLOT: Record<keyof FaceData, number> = {
    [K.noseWidth]: 0,
    [K.noseHeight]: 1,
    [K.noseLength]: 2,
    [K.noseBridge]: 3,
    [K.noseTip]: 4,
    [K.noseBridgeShift]: 5,
    [K.browHeight]: 6,
    [K.browWidth]: 7,
    [K.cheekboneHeight]: 8,
    [K.cheekboneWidth]: 9,
    [K.cheeksWidth]: 10,
    [K.eyes]: 11,
    [K.lips]: 12,
    [K.jawWidth]: 13,
    [K.jawHeight]: 14,
    [K.chinLength]: 15,
    [K.chinPosition]: 16,
    [K.chinWidth]: 17,
    [K.chinShape]: 18,
};

export const BODY_OVERLAY_SLOT: Record<keyof BodyData, HeadOverlay> = {
    [K.ageing]: HeadOverlay.Ageing,
    [K.blemishes]: HeadOverlay.Blemishes,
    [K.bodyBlemishes]: HeadOverlay.BodyBlemishes,
    [K.sunDamage]: HeadOverlay.SunDamage,
    [K.moles]: HeadOverlay.Moles,
};

export const overlayIndex = (value: number) => (value < 0 ? 255 : value);