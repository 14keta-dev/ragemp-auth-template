import Scene from "@/utils/cutscene/scene";
import PedElement from "@/utils/cutscene/elements/pedElement";
import { CharacterGender, CharacterSelectorDataType } from "@/shared";
import { getIntroEndPose, getIntroSegments, getIntroStart } from "./intro";
import WaypointSceneCamera from "../../waypointSceneCamera";
import InteriorElement from "../../elements/InteriorElement";

const IPL = "apa_v_mp_h_01_a";
const PIN_INTERIOR_IN_MEMORY = "0x2CA429C029CCF247";
const SCENE_TIME = 18;
const INTRO_FADE_IN_MS = 600;
const INTRO_SPEED = 2.5;

export type ZoomSide = "front" | "left" | "right" | "overview";
export type Vec = { x: number; y: number; z: number };
export type CamPose = { pos: Vec; rot: Vec; fov: number };
export type SelectablePed = { characterId: number; element: PedElement; zoomElevation?: number; zoomSide?: ZoomSide };
const FREEMODE_MODEL: Record<CharacterGender, string> = {
    [CharacterGender.Male]: "mp_m_freemode_01",
    [CharacterGender.Female]: "mp_f_freemode_01",
};

const getSlots = () => [
    {
        position: new mp.Vector3(-787.3158, 343.1407, 215.8214),
        rotation: new mp.Vector3(0, 0, -25.2371),
        animation: { dict: "rcmfanatic3", name: "binoculars" },
        zoomElevation: 15,
        zoomSide: "right" as ZoomSide,
    },
    {
        position: new mp.Vector3(-786.6243, 338.1798, 216.3385),
        rotation: new mp.Vector3(0, 0, -4.8042),
        animation: { dict: "amb@world_human_sunbathe@male@back@base", name: "base" },
        zoomElevation: 60,
    },
    {
        position: new mp.Vector3(-784.3819, 339.6377, 215.8885),
        rotation: new mp.Vector3(0, 0, 179.9596),
        animation: { dict: "timetable@maid@couch@", name: "base" },
        zoomElevation: 15,
    },
];

export function getOverviewPose(): Omit<CamPose, "fov"> {
    return getIntroEndPose();
}

export function buildCharacterSelectScene(characters: CharacterSelectorDataType[], onIntroDone: () => void) {
    const destination = new mp.Vector3(-786.8663, 315.7642, 217.6385);

    const segments = getIntroSegments().map(segment => ({
        ...segment,
        ms: Math.round(segment.ms / INTRO_SPEED),
    }));

    const camera = new WaypointSceneCamera(getIntroStart(), segments, {
        fade: { inMs: INTRO_FADE_IN_MS, outMs: 0 },
        loop: false,
        onFinished: onIntroDone,
    });

    const scene = new Scene(destination, camera, SCENE_TIME, { startCameraAfterLoad: true })
        .addElement(new InteriorElement(IPL, destination, PIN_INTERIOR_IN_MEMORY));

    const slots = getSlots();
    const peds: SelectablePed[] = [];

    for (const character of characters) {
        const slot = slots[character.slot];
        if (!slot) {
            mp.console.logWarning(`[charselect] no scene position for slot ${character.slot}, skipping`);
            continue;
        }

        const model = FREEMODE_MODEL[character.sex];
        if (!model) {
            mp.console.logError(`[charselect] bad sex value: ${character.sex} (character ${character.characterId})`);
            continue;
        }

        const element = new PedElement({
            position: slot.position,
            rotation: slot.rotation,
            animation: slot.animation,
            model,
            charData: character.character,
            gender: character.sex,
        });

        scene.addElement(element);
        peds.push({ characterId: character.characterId, element, zoomElevation: slot.zoomElevation, zoomSide: slot.zoomSide });
    }

    return { scene, peds };
}