import { countEntries } from "./entries";
import { state } from "./state";
import { n } from "./utils";

const hudLine = (text: string, y: number) =>
    mp.game.graphics.drawText(text, [0.01, y], { font: 4, color: [255, 255, 255, 230], scale: [0.32, 0.32], outline: true });

export const drawPlaybackHud = (elapsedMs: number, totalMs: number) =>
    hudLine(`PLAYBACK ${(elapsedMs / 1000).toFixed(1)} / ${(totalMs / 1000).toFixed(1)} s`, 0.62);

export const drawHud = (now: number) => {
    const { camPos, camRot, fromPose, toPose, active } = state;

    mp.game.graphics.drawRect(0.5, 0.5, 0.0025, 0.0045, 255, 60, 60, 200, false);

    hudLine(`CAM  ${n(camPos.x)}, ${n(camPos.y)}, ${n(camPos.z)}  |  rot ${n(camRot.x)}, ${n(camRot.y)}, ${n(camRot.z)}`, 0.62);
    hudLine(`FROM ${fromPose ? "set" : "-"}   TO ${toPose ? "set" : "-"}   duration ${state.shotDuration} ms   shots ${countEntries("shot")}   elements ${countEntries("element")}`, 0.645);
    hudLine(`move step ${n(state.posStep)} m (=/-)   rot step ${state.rotStep}\u00B0   Shift x5 / Ctrl x0.2`, 0.67);

    if (active) {
        hudLine(`EDIT ${active.kind} '${active.model}'  pos ${n(active.pos.x)}, ${n(active.pos.y)}, ${n(active.pos.z)}  rot ${n(active.rot.x)}, ${n(active.rot.y)}, ${n(active.rot.z)}`, 0.695);
    }
    if (state.recording) {
        hudLine(`\u25CF REC ${((now - state.recStart) / 1000).toFixed(1)} s  (${state.take.length} samples)`, 0.72);
    }
};
