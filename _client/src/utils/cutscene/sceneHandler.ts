import Scene from "./scene";

export default class SceneHandler {
    static activeScene: Scene | null = null;

    static startScene(scene: Scene) {
        if (this.activeScene !== null) {
            mp.console.logWarning("[scene] startScene ignored: a scene is already active (call endScene first)");
            return;
        }

        this.activeScene = scene;
        scene.load().catch((e) => mp.console.logError(`[scene] load failed: ${e}`));
    }

    static endScene() {
        const scene = this.activeScene;
        if (!scene) return;

        this.activeScene = null;
        scene.unload();
    }
}