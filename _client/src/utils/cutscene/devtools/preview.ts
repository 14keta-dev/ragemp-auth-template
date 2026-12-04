import { CAM_FOV } from "./config";
import { state } from "./state";
import { Pose } from "./types";
import { say, sleep, toMpVector } from "./utils";

const createCam = (pose: Pose) => mp.cameras.new("default", toMpVector(pose.pos), toMpVector(pose.rot), CAM_FOV);

export const previewShot = async (ms?: number) => {
    const { fromPose, toPose } = state;
    if (!fromPose || !toPose) return say("Set both poses first (1 = from, 2 = to).");
    if (state.previewing || state.recording || state.playback) return;

    state.previewing = true;
    const duration = ms ?? state.shotDuration;
    const camA = createCam(fromPose);
    const camB = createCam(toPose);

    camA.setActive(true);
    mp.game.cam.renderScriptCams(true, false, 0, true, false);
    await sleep(100);
    (camB as any).setActiveWithInterp(camA.handle, duration, 0, 0);
    await sleep(duration + 200);

    camB.setActive(false);
    camA.destroy();
    camB.destroy();

    if (state.freeCam) {
        state.freeCam.setActive(true);
        mp.game.cam.renderScriptCams(true, false, 0, true, false);
    }
    state.previewing = false;
    state.lastFrame = Date.now();
};
