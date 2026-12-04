import { PartEditor } from "./PartEditor";
import { BLANK_UNDERSHIRT, ComponentSlot as Slot } from "./constants";
import type { ClothesType } from "./type";

export class Clothes extends PartEditor<ClothesType> {
    apply() {
        const { topData, legs, shoes } = this.data;
        const set = (slot: Slot, drawable: number) =>
            this.player.setComponentVariation(slot, drawable, 0, 0);

        set(Slot.Torso, topData.torso);
        set(Slot.Top, topData.top);
        set(Slot.Undershirt, BLANK_UNDERSHIRT[this.gender]);
        set(Slot.Legs, legs);
        set(Slot.Shoes, shoes);
    }
}