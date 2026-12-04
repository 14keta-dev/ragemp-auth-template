import SceneElement from "./elements/sceneElement";
import ISceneCamera from "./iSceneCamera";

const LOAD_TIMEOUT_MS = 10000;
const LOAD_ALL_TIMEOUT_MS = 15000;

export type SceneOptions = {
    startCameraAfterLoad?: boolean;
};

export default class Scene {
    public elements: SceneElement[] = [];

    activeCamera: CameraMp | null = null;
    interpCamera: CameraMp | null = null;

    private cancelled = false;

    constructor(
        private readonly centerPosition: Vector3,
        private sceneCamera: ISceneCamera | null,
        private sceneTime?: number,
        private readonly options: SceneOptions = {},
    ) { }

    async load() {
        this.cancelled = false;

        if (this.sceneTime) {
            mp.game.time.setClockTime(this.sceneTime, 1, 1);
        }

        this.prepareStreaming();

        const holdCamera = this.options.startCameraAfterLoad === true;
        if (holdCamera) {

            mp.game.cam.doScreenFadeOut(0);
        } else {
            this.activateCamera();
        }

        const pending: Promise<void>[] = [];

        for (const element of this.elements) {
            if (this.cancelled) return;

            const name = element.constructor.name;
            element.create(mp.players.local.dimension);

            const ready = await this.waitLoaded(element, LOAD_TIMEOUT_MS);
            if (this.cancelled) return;

            if (!ready) {
                mp.console.logWarning(`[scene] ${name} not loaded after ${LOAD_TIMEOUT_MS}ms, continuing anyway`);
            }
            pending.push(this.loadElement(element));
        }
        await Promise.race([Promise.all(pending), mp.game.waitAsync(LOAD_ALL_TIMEOUT_MS)]);
        if (this.cancelled) return;

        if (holdCamera) {
            this.activateCamera();
        }
    }

    unload() {
        this.cancelled = true;

        for (const element of this.elements) {
            element.destroy();
        }

        this.activeCamera?.setActive(false);
        mp.game.cam.renderScriptCams(false, false, 0, false, false);


        const floatingCam = this.sceneCamera?.getActiveCamera() ?? null;
        this.sceneCamera?.stop();

        this.destroyCamera(floatingCam);
        this.destroyCamera(this.activeCamera);
        this.destroyCamera(this.interpCamera);

        this.activeCamera = null;
        this.interpCamera = null;

        this.releaseStreaming();
    }

    activateCamera() {
        this.sceneCamera?.start();
    }

    addElement(element: SceneElement) {
        this.elements.push(element);
        return this;
    }

    removeElement(element: SceneElement) {
        const idx = this.elements.findIndex(el => el === element);
        if (idx === -1) {
            return;
        }

        this.elements.splice(idx, 1);
    }

    switchCamera(position: Vector3, rotation: Vector3, interpolationTime: number) {
        this.destroyCamera(this.interpCamera);
        this.interpCamera = this.sceneCamera ? this.sceneCamera.getActiveCamera() : this.activeCamera;

        if (this.sceneCamera) {
            this.sceneCamera.stop();
            this.sceneCamera = null;
        }

        const newCamera = mp.cameras.new('sceneCam', position, rotation);
        newCamera.setCoord(position.x, position.y, position.z);
        newCamera.setRot(rotation.x, rotation.y, rotation.z, 2);
        this.activeCamera = newCamera;

        if (this.interpCamera) {
            newCamera.setActiveWithInterp(this.interpCamera.handle, interpolationTime, 0, 0);
            mp.game.cam.renderScriptCams(true, true, interpolationTime, false, false);
        } else {

            newCamera.setActive(true);
            mp.game.cam.renderScriptCams(true, false, 0, false, false);
        }
    }

    takeOverCamera(position: Vector3, rotation: Vector3): CameraMp {
        const old = this.sceneCamera?.getActiveCamera() ?? this.activeCamera;
        const fov = old && mp.cameras.exists(old) ? old.getFov() : null;

        this.sceneCamera?.stop();
        this.sceneCamera = null;

        const cam = mp.cameras.new('sceneCam', position, rotation);
        cam.setCoord(position.x, position.y, position.z);
        cam.setRot(rotation.x, rotation.y, rotation.z, 2);
        if (fov !== null) cam.setFov(fov);
        cam.setActive(true);
        mp.game.cam.renderScriptCams(true, false, 0, false, false);

        for (const stale of new Set([old, this.activeCamera, this.interpCamera])) {
            this.destroyCamera(stale);
        }

        this.interpCamera = null;
        this.activeCamera = cam;
        return cam;
    }

    switchSceneCamera(sceneCamera: ISceneCamera) {
        this.sceneCamera = sceneCamera;
        sceneCamera.start(this.activeCamera ?? undefined);
    }

    private async waitLoaded(element: SceneElement, timeoutMs: number): Promise<boolean> {
        const start = Date.now();

        while (!this.cancelled && !element.isLoaded()) {
            if (Date.now() - start >= timeoutMs) {
                return false;
            }

            mp.game.streaming.requestCollisionAtCoord(
                this.centerPosition.x, this.centerPosition.y, this.centerPosition.z
            );
            await mp.game.waitAsync(100);
        }

        return element.isLoaded();
    }

    private async loadElement(element: SceneElement) {
        const name = element.constructor.name;
        let tries = 0;

        while (!this.cancelled && !element.isLoaded()) {

            mp.game.streaming.requestCollisionAtCoord(
                this.centerPosition.x, this.centerPosition.y, this.centerPosition.z
            );

            await mp.game.waitAsync(200);

            if (++tries % 25 === 0) {
                mp.console.logWarning(`[scene] ${name} still not loaded after ${tries * 200}ms`);
            }
        }

        if (this.cancelled) {
            return;
        }

        mp.console.logInfo(`[scene] ${name} loaded, running onLoad`);

        try {
            await element.onLoad();
        } catch (e) {
            mp.console.logError(`[scene] ${name}.onLoad failed: ${e}`);
        }
    }

    private prepareStreaming() {
        const { x, y, z } = this.centerPosition;
        const player = mp.players.local;

        player.position = this.centerPosition;
        player.freezePosition(true);
        player.setAlpha(0);

        mp.game.streaming.setFocusPosAndVel(x, y, z, 0, 0, 0);
        mp.game.streaming.requestCollisionAtCoord(x, y, z);
    }

    private releaseStreaming() {
        const player = mp.players.local;

        mp.game.streaming.clearFocus();
        player.freezePosition(false);
        player.setAlpha(255);

    }

    private destroyCamera(camera: CameraMp | null) {
        if (camera && mp.cameras.exists(camera)) {
            camera.setActive(false);
            camera.destroy(true);
        }
    }
}