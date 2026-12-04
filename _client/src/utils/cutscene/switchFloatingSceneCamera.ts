import ISceneCamera from "./iSceneCamera";
import { clearTimer, createCamera, destroyCamera } from "./utils";

export type TransactionCamera = [[Vector3, Vector3], [Vector3, Vector3], number][];

export default class SwitchFloatingSceneCamera implements ISceneCamera {
    protected activeCamera: CameraMp | null = null;
    protected interpCamera: CameraMp | null = null;
    protected activeIdx = -1;
    protected timeout: ReturnType<typeof setTimeout> | null = null;
    protected isActive = false;

    constructor(
        protected readonly transitions: TransactionCamera,
        protected readonly loop = true,
    ) { }

    getActiveCamera(): CameraMp | null {
        return this.activeCamera;
    }

    start(_interpCamera?: CameraMp) {
        if (this.isActive) return;

        this.activeIdx = -1;
        this.isActive = true;
        void this.switchNext();
    }

    stop(): void {
        this.isActive = false;
        this.timeout = clearTimer(this.timeout);
        this.releaseCameras();
    }

    protected beforeTransition(): void { }

    protected async switchNext() {
        if (!this.isActive) return;

        this.activeIdx = this.activeIdx === this.transitions.length - 1 ? 0 : this.activeIdx + 1;

        this.beforeTransition();
        this.releaseCameras();

        const [[fromPos, fromRot], [toPos, toRot], ms] = this.transitions[this.activeIdx];

        const interp = createCamera("interp", fromPos, fromRot);
        interp.setActive(true);
        this.interpCamera = interp;
        mp.game.cam.renderScriptCams(true, false, 0, true, true);

        await mp.game.waitAsync(10);
        if (!this.isActive) return;

        const active = createCamera("active", toPos, toRot);
        active.setActiveWithInterp(interp.handle, ms, 0, 0);
        this.activeCamera = active;
        mp.game.cam.renderScriptCams(true, true, ms, false, false);

        this.scheduleNext(ms);
    }

    protected scheduleNext(ms: number) {
        const isLast = this.activeIdx === this.transitions.length - 1;
        if (isLast && !this.loop) return;

        this.timeout = setTimeout(() => void this.switchNext(), ms);
    }

    private releaseCameras() {
        destroyCamera(this.interpCamera);
        destroyCamera(this.activeCamera);
        this.interpCamera = null;
        this.activeCamera = null;
    }
}