import { Eye, Wind, Angry, ScanFace, Smile, Meh, type LucideIcon } from "lucide-react";
import type { FaceData } from "../shared/form";

export type FaceControlItem =
    | { kind: "slider"; name: keyof FaceData }
    | { kind: "xy"; label: string; x: keyof FaceData; y: keyof FaceData };

export interface FaceSection {
    title: string;
    items: FaceControlItem[];
}

export interface FaceControlsGroup {
    label: string;
    sections: FaceSection[];
    icon: LucideIcon;
}

export const FACE_CONTROLS_CATEGORYS: FaceControlsGroup[] = [
    {
        label: "Nose",
        icon: Wind,
        sections: [
            {
                title: "Nose",
                items: [
                    { kind: "xy", label: "Width / Height", x: "noseWidth", y: "noseHeight" },
                    { kind: "xy", label: "Length / Bridge", x: "noseLength", y: "noseBridge" },
                    { kind: "xy", label: "Shift / Tip", x: "noseBridgeShift", y: "noseTip" },
                ],
            },
        ],
    },
    {
        label: "Brows",
        icon: Angry,
        sections: [
            { title: "Brows", items: [{ kind: "xy", label: "Width / Height", x: "browWidth", y: "browHeight" }] },
        ],
    },
    {
        label: "Jaw",
        icon: ScanFace,
        sections: [
            { title: "Jaw", items: [{ kind: "xy", label: "Width / Height", x: "jawWidth", y: "jawHeight" }] },
            {
                title: "Chin",
                items: [
                    { kind: "xy", label: "Length / Position", x: "chinLength", y: "chinPosition" },
                    { kind: "xy", label: "Width / Shape", x: "chinWidth", y: "chinShape" },
                ],
            },
        ],
    },
    {
        label: "Lips",
        icon: Smile,
        sections: [{ title: "Lips", items: [{ kind: "slider", name: "lips" }] }],
    },
    {
        label: "Jowls",
        icon: Meh,
        sections: [
            { title: "Cheeks", items: [{ kind: "slider", name: "cheeksWidth" }] },
            {
                title: "Cheekbones",
                items: [{ kind: "xy", label: "Width / Height", x: "cheekboneWidth", y: "cheekboneHeight" }],
            },
        ],
    },
    {
        label: "Eyes",
        icon: Eye,
        sections: [{ title: "Eyes", items: [{ kind: "slider", name: "eyes" }] }],
    },
];