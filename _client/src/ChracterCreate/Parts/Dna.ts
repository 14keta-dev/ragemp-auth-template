import { PartEditor } from "./PartEditor";
import type { DnaType } from "./type";

export class Dna extends PartEditor<DnaType> {
    apply() {
        const d = this.data;
        this.player.setHeadBlendData(
            d.shapeFirstId, d.shapeSecondId, 0,
            d.skinFirstId, d.skinSecondId, 0,
            d.shapeMix, d.skinMix, 0.0, false,
        );
    }
}