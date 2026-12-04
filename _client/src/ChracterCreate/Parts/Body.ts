import { PartEditor } from "./PartEditor";
import { BODY_OVERLAY_SLOT, overlayIndex } from "./constants";
import type { BodyType } from "./type";

export class Body extends PartEditor<BodyType> {
    apply() {
        for (const key of Object.keys(BODY_OVERLAY_SLOT) as (keyof BodyType)[]) {
            const { value, saturation } = this.data[key];
            this.player.setHeadOverlay(BODY_OVERLAY_SLOT[key], overlayIndex(value), saturation, 0, 0);
        }
    }
}