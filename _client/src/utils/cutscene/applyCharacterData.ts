import { CharacterData, CharacterDataType as T, CharacterGender } from "@/shared";
import { BLANK_UNDERSHIRT, BODY_OVERLAY_SLOT, ComponentSlot, FACE_FEATURE_SLOT, HeadOverlay, overlayIndex } from "./slots";

export function applyCharacterData(ped: PedMp, data: CharacterData, gender: CharacterGender) {
    const dna = data[T.Dna];
    ped.setHeadBlendData(
        dna.shapeFirstId, dna.shapeSecondId, 0,
        dna.skinFirstId, dna.skinSecondId, 0,
        dna.shapeMix, dna.skinMix, 0, false,
    );

    const face = data[T.Face];
    for (const key of Object.keys(FACE_FEATURE_SLOT) as (keyof typeof face)[]) {
        ped.setFaceFeature(FACE_FEATURE_SLOT[key], face[key]);
    }

    const hair = data[T.Hair];
    ped.setComponentVariation(ComponentSlot.Hair, hair.hairStyle, 0, 0);
    ped.setHairColor(hair.hairColor, hair.hairColor);
    ped.setHeadOverlay(HeadOverlay.Eyebrows, overlayIndex(hair.browsStyle), 1);
    ped.setHeadOverlayColor(HeadOverlay.Eyebrows, 1, hair.browsColor, hair.browsColor);
    ped.setHeadOverlay(HeadOverlay.FacialHair, overlayIndex(hair.facialHair), 1);
    ped.setHeadOverlayColor(HeadOverlay.FacialHair, 1, hair.facialColor, hair.facialColor);

    const body = data[T.Body];
    for (const key of Object.keys(BODY_OVERLAY_SLOT) as (keyof typeof body)[]) {
        const { value, saturation } = body[key];
        ped.setHeadOverlay(BODY_OVERLAY_SLOT[key], overlayIndex(value), saturation);
    }

    const { topData, legs, shoes } = data[T.Clothes];
    const set = (slot: ComponentSlot, drawable: number) => ped.setComponentVariation(slot, drawable, 0, 0);
    set(ComponentSlot.Top, topData.top);
    set(ComponentSlot.Torso, topData.torso);
    set(ComponentSlot.Undershirt, BLANK_UNDERSHIRT[gender]);
    set(ComponentSlot.Legs, legs);
    set(ComponentSlot.Shoes, shoes);
}