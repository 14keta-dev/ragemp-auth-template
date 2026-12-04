import { useEffect, useRef } from "react";
import { useForm, useFormContext, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
    CharacterDataKeys,
    CharacterGender,
    CharacterOptions,
    DEFAULT_PARENT_IDS,
    OVERLAY_MAX,
    type CharacterDataType,
} from "@shared";
import { dnaSchema } from "./dnaSchema";
import { callUpdateData } from "../updateData";


const unit = z.number().min(-1).max(1);

export const faceSchema = z.object({
    noseWidth: unit,
    noseHeight: unit,
    noseLength: unit,
    noseBridge: unit,
    noseTip: unit,
    noseBridgeShift: unit,
    browHeight: unit,
    browWidth: unit,
    jawWidth: unit,
    jawHeight: unit,
    chinLength: unit,
    chinPosition: unit,
    chinWidth: unit,
    chinShape: unit,
    lips: unit,
    cheeksWidth: unit,
    cheekboneHeight: unit,
    cheekboneWidth: unit,
    eyes: unit,
});
export type FaceData = z.infer<typeof faceSchema>;

type FaceControl = {
    name: keyof FaceData;
    label: string;
    group: string;
    left: string;
    right: string;
    invert?: boolean;
};

export const FACE_CONTROLS: FaceControl[] = [
    { name: "noseWidth", label: "Width", group: "Nose", left: "Narrow", right: "Wide" },
    { name: "noseHeight", label: "Height", group: "Nose", left: "Low", right: "High", invert: true },
    { name: "noseLength", label: "Length", group: "Nose", left: "Short", right: "Long", invert: true },
    { name: "noseBridge", label: "Bridge", group: "Nose", left: "Flat", right: "Raised" },
    { name: "noseTip", label: "Tip", group: "Nose", left: "Down", right: "Up", invert: true },
    { name: "noseBridgeShift", label: "Bridge shift", group: "Nose", left: "Left", right: "Right", invert: true },
    { name: "browHeight", label: "Height", group: "Brows", left: "Low", right: "High", invert: true },
    { name: "browWidth", label: "Width", group: "Brows", left: "Narrow", right: "Wide" },
    { name: "eyes", label: "Opening", group: "Eyes", left: "Narrow", right: "Wide", invert: true },
    { name: "cheekboneHeight", label: "Cheekbone height", group: "Cheeks", left: "Low", right: "High", invert: true },
    { name: "cheekboneWidth", label: "Cheekbone width", group: "Cheeks", left: "Narrow", right: "Wide" },
    { name: "cheeksWidth", label: "Fullness", group: "Cheeks", left: "Hollow", right: "Full", invert: true },
    { name: "jawWidth", label: "Width", group: "Jaw", left: "Narrow", right: "Wide" },
    { name: "jawHeight", label: "Height", group: "Jaw", left: "Low", right: "High", invert: true },
    { name: "chinLength", label: "Length", group: "Chin", left: "Short", right: "Long" },
    { name: "chinPosition", label: "Position", group: "Chin", left: "Back", right: "Forward" },
    { name: "chinWidth", label: "Width", group: "Chin", left: "Narrow", right: "Wide" },
    { name: "chinShape", label: "Shape", group: "Chin", left: "Round", right: "Square" },
    { name: "lips", label: "Fullness", group: "Lips", left: "Thin", right: "Full", invert: true },
];


const overlay = (max: number) =>
    z.object({
        value: z.number().int().min(-1).max(max),
        saturation: z.number().min(0).max(1),
    });

export const SKIN_OVERLAYS = [
    { name: "ageing", label: "Ageing", max: OVERLAY_MAX.ageing },
    { name: "blemishes", label: "Blemishes", max: OVERLAY_MAX.blemishes },
    { name: "bodyBlemishes", label: "Body blemishes", max: OVERLAY_MAX.bodyBlemishes },
    { name: "sunDamage", label: "Sun damage", max: OVERLAY_MAX.sunDamage },
    { name: "moles", label: "Moles and freckles", max: OVERLAY_MAX.moles },
] as const;

export const skinSchema = z.object({
    ageing: overlay(OVERLAY_MAX.ageing),
    blemishes: overlay(OVERLAY_MAX.blemishes),
    bodyBlemishes: overlay(OVERLAY_MAX.bodyBlemishes),
    sunDamage: overlay(OVERLAY_MAX.sunDamage),
    moles: overlay(OVERLAY_MAX.moles),
});


const index = (count: number) =>
    z.number().int().min(0).max(count - 1);

const M = CharacterGender.Male;

export const OPTION_COUNT = {
    hairStyle: CharacterOptions[CharacterDataKeys.hairStyle][M].length,
    hairColor: CharacterOptions[CharacterDataKeys.hairColor].length,
    browsStyle: CharacterOptions[CharacterDataKeys.browsStyle].length,
    browsColor: CharacterOptions[CharacterDataKeys.browsColor].length,
    facialHair: CharacterOptions[CharacterDataKeys.facialHair][M].length,
    facialColor: CharacterOptions[CharacterDataKeys.facialColor].length,
    top: CharacterOptions[CharacterDataKeys.topData].top[M].length,
    legs: CharacterOptions[CharacterDataKeys.legs][M].length,
    shoes: CharacterOptions[CharacterDataKeys.shoes][M].length,
};

export const hairSchema = z.object({
    hairStyle: index(OPTION_COUNT.hairStyle),
    hairColor: index(OPTION_COUNT.hairColor),
    browsStyle: index(OPTION_COUNT.browsStyle),
    browsColor: index(OPTION_COUNT.browsColor),
    facialHair: index(OPTION_COUNT.facialHair),
    facialColor: index(OPTION_COUNT.facialColor),
});

export const clothesSchema = z.object({
    top: index(OPTION_COUNT.top),
    legs: index(OPTION_COUNT.legs),
    shoes: index(OPTION_COUNT.shoes),
});


export const characterSchema = dnaSchema
    .merge(faceSchema)
    .merge(skinSchema)
    .merge(hairSchema)
    .merge(clothesSchema);

export type CharacterFormData = z.infer<typeof characterSchema>;

const zeroFace = Object.fromEntries(FACE_CONTROLS.map((c) => [c.name, 0])) as FaceData;
const emptyOverlay = { value: -1, saturation: 1 };

export const defaultCharacter: CharacterFormData = {
    // dna
    firstname: "",
    surname: "",
    gender: CharacterGender.Male,
    age: 25,
    shapeFirstId: DEFAULT_PARENT_IDS.father,
    shapeSecondId: DEFAULT_PARENT_IDS.mother,
    skinFirstId: DEFAULT_PARENT_IDS.father,
    skinSecondId: DEFAULT_PARENT_IDS.mother,
    shapeMix: 0.5,
    skinMix: 0.5,
    // face
    ...zeroFace,
    // skin
    ageing: { ...emptyOverlay },
    blemishes: { ...emptyOverlay },
    bodyBlemishes: { ...emptyOverlay },
    sunDamage: { ...emptyOverlay },
    moles: { ...emptyOverlay },
    // hair
    hairStyle: 0,
    hairColor: 0,
    browsStyle: 0,
    browsColor: 0,
    facialHair: 0,
    facialColor: 0,
    // clothes
    top: 0,
    legs: 0,
    shoes: 0,
};

export const useCharacterForm = () =>
    useForm<CharacterFormData>({
        resolver: zodResolver(characterSchema),
        defaultValues: defaultCharacter,
    });

export function useCategorySync(
    type: CharacterDataType,
    build: (values: CharacterFormData) => unknown,
) {
    const { control } = useFormContext<CharacterFormData>();
    const values = useWatch({ control }) as CharacterFormData;
    const lastSent = useRef<string | undefined>(undefined);

    useEffect(() => {
        const payload = build(values);
        const key = JSON.stringify(payload);
        if (key === lastSent.current) return;

        const t = setTimeout(() => {
            lastSent.current = key;
            callUpdateData(type, payload);
        }, 30);
        return () => clearTimeout(t);
    }, [type, build, values]);
}

export function useApplyValues() {
    const { setValue } = useFormContext<CharacterFormData>();
    return (partial: Partial<CharacterFormData>) => {
        (Object.entries(partial) as [keyof CharacterFormData, never][]).forEach(([k, v]) =>
            setValue(k, v, { shouldDirty: true }),
        );
    };
}