import { charCreatorConfig } from "./config";

export type CameraPosition = {
    position: Vector3;
    rotation: Vector3;
};

export type CameraTimings = {
    fade: number;
    switchFade: number;
    switchFadeDelay: number;
    glide: number;
};

type Timer = ReturnType<typeof setTimeout> | null;

export class CameraController {
    private camera: CameraMp | null = null;
    private positions: CameraPosition[] = [];
    private nextIndex = 0;

    private fadeTimer: Timer = null;

    private glideSource: CameraMp | null = null;
    private glideTimer: Timer = null;

    constructor(private readonly timings: CameraTimings) { }

    init() {
        mp.keys.bind(charCreatorConfig.cameraSwitchKey, false, this.cycle);
    }

    setCameras(positions: CameraPosition[], glide = false) {
        this.positions = positions;
        this.nextIndex = 0;

        if (glide && this.camera && this.fadeTimer === null && positions.length > 0) {
            this.glideToFirst();
        } else {
            this.cycle(true);
        }
    }

    destroy() {
        mp.keys.unbind(charCreatorConfig.cameraSwitchKey, false, this.cycle);
        this.finishGlide();

        if (this.fadeTimer !== null) {
            this.fadeTimer = this.clear(this.fadeTimer);
            mp.game.cam.doScreenFadeIn(0);
        }

        this.destroyCamera();
        mp.game.cam.renderScriptCams(false, false, 0, true, true);
    }

    private createCamera({ position, rotation }: CameraPosition): CameraMp {
        const camera = mp.cameras.new("charcam");
        camera.setCoord(position.x, position.y, position.z);
        camera.setRot(rotation.x, rotation.y, rotation.z, 2);
        return camera;
    }

    private glideToFirst() {
        const previous = this.camera;
        if (!previous) return;

        this.finishGlide();

        const camera = this.createCamera(this.positions[0]);
        camera.setActiveWithInterp(previous.handle, this.timings.glide, 1, 1);

        this.camera = camera;
        this.glideSource = previous;
        this.nextIndex = 1;

        mp.game.cam.renderScriptCams(true, false, 0, true, true);

        this.glideTimer = setTimeout(() => {
            this.glideTimer = null;
            this.finishGlide();
        }, this.timings.glide + 50);
    }

    private finishGlide() {
        this.glideTimer = this.clear(this.glideTimer);
        this.glideSource?.destroy(true);
        this.glideSource = null;
    }

    private cycle = (isSwitch = false) => {
        if (this.positions.length < 1) return;

        this.finishGlide();
        this.fade(isSwitch);
        this.destroyCamera();

        if (this.nextIndex > this.positions.length - 1) this.nextIndex = 0;

        const camera = this.createCamera(this.positions[this.nextIndex]);
        camera.setActive(true);
        this.camera = camera;
        this.nextIndex += 1;

        mp.game.cam.renderScriptCams(true, false, 0, true, true);
    };

    private fade(isSwitch: boolean) {
        mp.game.cam.doScreenFadeOut(0);
        this.fadeTimer = this.clear(this.fadeTimer);

        if (!isSwitch) {
            mp.game.cam.doScreenFadeIn(this.timings.fade);
            return;
        }

        this.fadeTimer = setTimeout(() => {
            this.fadeTimer = null;
            mp.game.cam.doScreenFadeIn(this.timings.switchFade);
        }, this.timings.switchFadeDelay);
    }

    private destroyCamera() {
        if (!this.camera) return;
        this.camera.setActive(false);
        this.camera.destroy(true);
        this.camera = null;
    }

    private clear(timer: Timer): null {
        if (timer !== null) clearTimeout(timer);
        return null;
    }
}