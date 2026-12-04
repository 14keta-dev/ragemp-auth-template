import type { CharacterSelectorDataType } from "@/shared";
import SceneHandler from "@/utils/cutscene/sceneHandler";
import { ZOOM } from "./config";
import { SelectCamera } from "./selectCamera";
import { PedFader } from "./pedFader";
import { FrameLoop } from "./frameLoop";
import { buildCharacterSelectScene, getOverviewPose } from "@/utils/cutscene/scene/characterSelect/scene";

export class CharacterSelectService {
    private selectedId: number | null = null;
    private destroyed = false;

    private camera: SelectCamera | null = null;
    private fader: PedFader | null = null;

    private readonly loop = new FrameLoop((now, dt) => {
        const fading = this.fader?.tick(dt) ?? false;
        const moving = this.camera?.tick(now, dt) ?? false;
        return fading || moving;
    });

    private readonly getSelected = () => this.selectedId;

    constructor(private readonly characters: CharacterSelectorDataType[]) { }

    init() {
        SceneHandler.endScene();

        const { scene, peds } = buildCharacterSelectScene(this.characters, () => {
            this.camera?.onIntroDone();
            this.loop.ensure();
        });

        this.camera = new SelectCamera(scene, peds, { ...getOverviewPose(), fov: ZOOM.fov }, this.getSelected);
        this.fader = new PedFader(peds, this.getSelected);

        SceneHandler.startScene(scene);
    }

    select(characterId: number | null) {
        if (this.destroyed) return;

        this.selectedId = characterId;
        this.camera?.retarget();
        this.loop.ensure();
    }

    destroy() {
        this.destroyed = true;
        this.loop.stop();
        this.camera?.destroy();
        this.fader?.destroy();
        this.camera = null;
        this.fader = null;
    }
}