import ISceneCamera from "./iSceneCamera";

export default class FloatingSceneCamera implements ISceneCamera {
    private activeCamera: CameraMp | null = null;
    private interpCamera: CameraMp | null = null;
    private activeIdx: number = -1;
    private timeout: ReturnType<typeof setTimeout> | null = null;
    private isActive: boolean = false;

    constructor(
        private readonly transitions: [Vector3, Vector3, number][]
    ) { }

    getActiveCamera(): CameraMp | null {
        return this.activeCamera;
    }

    async start(interpCamera?: CameraMp) {
        if (this.isActive) {
            return;
        }

        this.isActive = true;

        if (interpCamera) {
            this.activeIdx = -1;
            this.interpCamera = interpCamera;
            this.switchNext();
            return;
        }

        const [interpPosition, interpRotation] = this.transitions[0];
        const [activePosition, activeRotation, ms] = this.transitions[1];

        const newInterp = mp.cameras.new('default');
        newInterp.setCoord(interpPosition.x, interpPosition.y, interpPosition.z);
        newInterp.setRot(interpRotation.x, interpRotation.y, interpRotation.z, 2);
        newInterp.setActive(true);
        this.interpCamera = newInterp;
        mp.game.cam.renderScriptCams(true, false, 0, true, true);

        await mp.game.waitAsync(10);

        if (!this.isActive) {
            return;
        }

        const newActive = mp.cameras.new('default');
        newActive.setCoord(activePosition.x, activePosition.y, activePosition.z);
        newActive.setRot(activeRotation.x, activeRotation.y, activeRotation.z, 2);
        newActive.setActiveWithInterp(newInterp.handle, ms, 0, 0);
        this.activeCamera = newActive;
        mp.game.cam.renderScriptCams(true, true, ms, false, false);

        this.activeIdx = 1;

        this.timeout = setTimeout(this.switchNext.bind(this), ms);
    }

    stop(): void {
        this.isActive = false;

        if (this.timeout !== null) {
            clearTimeout(this.timeout);
            this.timeout = null;
        }

        this.interpCamera?.destroy(true);
        this.interpCamera = null;
        this.activeCamera = null;
    }

    private switchNext() {
        if (!this.isActive) {
            return;
        }

        this.activeIdx = this.activeIdx === this.transitions.length - 1 ? 0 : this.activeIdx + 1;

        const [activePosition, activeRotation, ms] = this.transitions[this.activeIdx];

        const source = this.activeCamera ?? this.interpCamera;
        if (!source) {
            return;
        }

        if (this.activeCamera) {
            if (this.interpCamera && this.interpCamera !== this.activeCamera) {
                this.interpCamera.destroy(true);
            }

            this.interpCamera = this.activeCamera;
        }

        const newActive = mp.cameras.new('default');
        newActive.setCoord(activePosition.x, activePosition.y, activePosition.z);
        newActive.setRot(activeRotation.x, activeRotation.y, activeRotation.z, 2);
        newActive.setActiveWithInterp(source.handle, ms, 0, 0);
        this.activeCamera = newActive;
        mp.game.cam.renderScriptCams(true, true, ms, false, false);

        this.timeout = setTimeout(this.switchNext.bind(this), ms);
    }
}