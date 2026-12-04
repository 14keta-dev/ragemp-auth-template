import { PartEditor } from "./PartEditor";
import { ComponentSlot, HeadOverlay, overlayIndex } from "./constants";
import type { HairType } from "./type";

export class Hair extends PartEditor<HairType> {
    apply() {
        const d = this.data;
        this.player.setComponentVariation(ComponentSlot.Hair, d.hairStyle, 0, 2);
        this.player.setHairColor(d.hairColor, 0);
        this.player.setHeadOverlay(HeadOverlay.Eyebrows, overlayIndex(d.browsStyle), 1.0, d.browsColor, 0);
        this.player.setHeadOverlay(HeadOverlay.FacialHair, overlayIndex(d.facialHair), 1.0, d.facialColor, 0);
    }
}