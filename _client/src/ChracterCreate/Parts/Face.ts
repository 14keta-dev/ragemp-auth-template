import { PartEditor } from "./PartEditor";
import { FACE_FEATURE_SLOT } from "./constants";
import type { FaceType } from "./type";

export class Face extends PartEditor<FaceType> {
    apply() {
        for (const key of Object.keys(FACE_FEATURE_SLOT) as (keyof FaceType)[]) {
            this.player.setFaceFeature(FACE_FEATURE_SLOT[key], this.data[key]);
        }
    }
}