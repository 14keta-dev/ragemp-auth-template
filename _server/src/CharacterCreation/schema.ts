import { OVERLAY_MAX } from "@/shared";

export const FACE_KEYS = [
    "noseWidth", "noseHeight", "noseLength", "noseBridge", "noseTip", "noseBridgeShift",
    "browHeight", "browWidth", "jawWidth", "jawHeight",
    "chinLength", "chinPosition", "chinWidth", "chinShape",
    "lips", "cheeksWidth", "cheekboneHeight", "cheekboneWidth", "eyes",
] as const;

export type FaceKey = (typeof FACE_KEYS)[number];
export type OverlayKey = keyof typeof OVERLAY_MAX;
export const OVERLAY_KEYS = Object.keys(OVERLAY_MAX) as OverlayKey[];

export type CreateCharacterBody = {
    name: string;
    surname: string;
    age: number;
    sex: "male" | "female";
    dna: {
        shapeFirstId: number;
        shapeSecondId: number;
        skinFirstId: number;
        skinSecondId: number;
        shapeMix: number;
        skinMix: number;
    };
    hair: {
        hairStyle: number;
        hairColor: number;
        browsStyle: number;
        browsColor: number;
        facialHair: number;
        facialColor: number;
    };
    face: Record<FaceKey, number>;
    body: Record<OverlayKey, { value: number; saturation: number }>;
    clothes: { topData: { top: number; torso: number }; legs: number; shoes: number };
};

export type CharacterSaveInput = {
    firstName: unknown;
    lastName: unknown;
    age: unknown;
    gender: unknown;
    data: unknown;
};