import ISceneCamera from "./iSceneCamera";

export type CameraPoint = {
    position: Vector3;
    rotation: Vector3;
};

export type CameraSegment = CameraPoint & {
    ms: number;
    ease?: number;
};

export type WaypointCameraOptions = {
    fade?: { inMs: number; outMs?: number };
    loop?: boolean;
    onFinished?: () => void;
};

export default class WaypointSceneCamera implements ISceneCamera {
    private activeCamera: CameraMp | null = null;
    private interpCamera: CameraMp | null = null;
    private segmentIdx = 0;
    private timeout: ReturnType<typeof setTimeout> | null = null;
    private fadeTimeout: ReturnType<typeof setTimeout> | null = null;
    private isActive = false;

    constructor(
        private readonly startPoint: CameraPoint,
        private readonly segments: CameraSegment[],
        private readonly options: WaypointCameraOptions = {},
    ) { }

    getActiveCamera(): CameraMp | null {
        return this.activeCamera;
    }

    start(_interpCamera?: CameraMp) {
        if (this.isActive || this.segments.length === 0) {
            return;
        }

        this.isActive = true;
        void this.begin();
    }

    stop(): void {
        this.isActive = false;

        if (this.timeout !== null) {
            clearTimeout(this.timeout);
            this.timeout = null;
        }

        if (this.fadeTimeout !== null) {
            clearTimeout(this.fadeTimeout);
            this.fadeTimeout = null;
        }

        if (this.interpCamera !== this.activeCamera) {
            this.destroyCamera(this.interpCamera);
        }

        this.interpCamera = null;
        this.activeCamera = null;
    }

    private async begin() {
        if (!this.isActive) {
            return;
        }

        this.destroyCameras();
        this.segmentIdx = 0;
        this.playFade();

        const startCamera = this.createCamera(this.startPoint);
        startCamera.setActive(true);
        this.activeCamera = startCamera;
        mp.game.cam.renderScriptCams(true, false, 0, true, true);

        await mp.game.waitAsync(10);

        if (!this.isActive) {
            return;
        }

        this.playSegment();
    }

    private playSegment() {
        if (!this.isActive) {
            return;
        }

        const segment = this.segments[this.segmentIdx];
        const source = this.activeCamera;
        if (!source) {
            return;
        }

        if (this.interpCamera && this.interpCamera !== source) {
            this.destroyCamera(this.interpCamera);
        }
        this.interpCamera = source;

        const next = this.createCamera(segment);
        const ease = segment.ease ?? 0;
        next.setActiveWithInterp(source.handle, segment.ms, ease, ease);
        this.activeCamera = next;
        mp.game.cam.renderScriptCams(true, true, segment.ms, false, false);

        this.timeout = setTimeout(() => this.onSegmentDone(), segment.ms);
    }

    private onSegmentDone() {
        this.timeout = null;

        if (!this.isActive) {
            return;
        }

        if (this.segmentIdx < this.segments.length - 1) {
            this.segmentIdx++;
            this.playSegment();
            return;
        }

        if (this.options.loop) {
            void this.begin();
            return;
        }

        this.options.onFinished?.();
    }

    private playFade() {
        const fade = this.options.fade;
        if (!fade) {
            return;
        }

        const outMs = fade.outMs ?? 0;
        mp.game.cam.doScreenFadeOut(outMs);

        if (this.fadeTimeout !== null) {
            clearTimeout(this.fadeTimeout);
        }

        this.fadeTimeout = setTimeout(() => {
            this.fadeTimeout = null;
            mp.game.cam.doScreenFadeIn(fade.inMs);
        }, outMs);
    }

    private createCamera(point: CameraPoint): CameraMp {
        const camera = mp.cameras.new('default');
        camera.setCoord(point.position.x, point.position.y, point.position.z);
        camera.setRot(point.rotation.x, point.rotation.y, point.rotation.z, 2);
        return camera;
    }

    private destroyCamera(camera: CameraMp | null) {
        if (camera && mp.cameras.exists(camera)) {
            camera.setActive(false);
            camera.destroy(true);
        }
    }

    private destroyCameras() {
        this.destroyCamera(this.interpCamera);
        if (this.activeCamera !== this.interpCamera) {
            this.destroyCamera(this.activeCamera);
        }

        this.interpCamera = null;
        this.activeCamera = null;
    }
}