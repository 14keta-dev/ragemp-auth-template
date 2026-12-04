import { applyCamera, updateFlight, updateLook } from "./freeCam";
import { drawHud, drawPlaybackHud } from "./hud";
import { updateNudge } from "./items";
import { state } from "./state";
import { recordSample, stepPlayback } from "./take";

const onRender = () => {
    const cam = state.freeCam;
    if (!cam || state.previewing) return;

    mp.game.controls.disableAllControlActions(0);

    if (state.playback) {
        const { elapsed, total } = stepPlayback(cam);
        drawPlaybackHud(elapsed, total);
        return;
    }

    const now = Date.now();
    const dt = Math.min((now - state.lastFrame) / 1000, 0.1);
    state.lastFrame = now;

    updateLook();
    updateFlight(dt);
    applyCamera(cam);

    if (state.recording) recordSample(now);
    updateNudge(now);
    drawHud(now);
};

export const registerRenderLoop = () => {
    mp.events.add("render", onRender);
};
