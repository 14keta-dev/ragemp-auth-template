import type { ApiAppearance } from "@/shared";

const FACE_ORDER = [
    "noseWidth", "noseHeight", "noseLength", "noseBridge", "noseTip", "noseBridgeShift",
    "browHeight", "browWidth", "cheekboneHeight", "cheekboneWidth", "cheeksWidth",
    "eyes", "lips", "jawWidth", "jawHeight",
    "chinLength", "chinPosition", "chinWidth", "chinShape",
] as const;

const BODY_OVERLAYS = [
    ["blemishes", 0],
    ["ageing", 3],
    ["sunDamage", 7],
    ["moles", 9],
    ["bodyBlemishes", 11],
] as const;

const overlayIndex = (value: number) => (value < 0 ? 255 : value);

export function applyAppearance(player: PlayerMp, a: ApiAppearance) {
    const isMale = a.sex === "male";
    const faceFeatures = [...FACE_ORDER.map((key) => a[key]), 0];

    player.setCustomization(
        isMale,
        a.shapeFirstId, a.shapeSecondId, 0,
        a.skinFirstId, a.skinSecondId, 0,
        a.shapeMix, a.skinMix, 0,
        0,
        a.hairColor, 0,
        faceFeatures,
    );

    player.setClothes(2, a.hairStyle, 0, 2);
    player.setHeadOverlay(2, [overlayIndex(a.browsStyle), 1, a.browsColor, 0]);
    player.setHeadOverlay(1, [overlayIndex(a.facialHair), 1, a.facialColor, 0]);

    for (const [key, slot] of BODY_OVERLAYS) {
        player.setHeadOverlay(slot, [overlayIndex(a[`${key}Value`]), a[`${key}Saturation`], 0, 0]);
    }

    player.setClothes(3, a.torso, 0, 0);
    player.setClothes(11, a.top, 0, 0);
    player.setClothes(8, isMale ? 15 : 14, 0, 0);
    player.setClothes(4, a.legs, 0, 0);
    player.setClothes(6, a.shoes, 0, 0);
}