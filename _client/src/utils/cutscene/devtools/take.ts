import { shotCode } from "./codegen";
import { REC_INTERVAL_MS } from "./config";
import { sync } from "./entries";
import { applyCamera, snapshotPose } from "./freeCam";
import { poseAt, simplify } from "./path";
import { state } from "./state";
import { say } from "./utils";

const startRecording = () => {
    state.take = [];
    state.recStart = Date.now();
    state.lastSample = 0;
    state.recording = true;
    say("REC started. Fly the path, press 4 to stop.");
};

const stopRecording = () => {
    state.recording = false;

    const t = Date.now() - state.recStart;
    const last = state.take[state.take.length - 1];
    if (!last || last.t < t) state.take.push({ t, ...snapshotPose() });

    if (state.take.length < 2) {
        state.take = [];
        return say("Take too short, discarded.");
    }
    say(`REC stopped: ${state.take.length} samples, ${(t / 1000).toFixed(1)} s. 5 = play, 6 = save.`);
};

export const toggleRecording = () => {
    if (!state.freeCam) return say("Enable free cam first.");
    if (state.previewing || state.playback) return;

    if (state.recording) stopRecording();
    else startRecording();
};

export const recordSample = (now: number) => {
    const t = now - state.recStart;
    if (state.take.length === 0 || t - state.lastSample >= REC_INTERVAL_MS) {
        state.take.push({ t, ...snapshotPose() });
        state.lastSample = t;
    }
};

export const playTake = () => {
    if (!state.freeCam) return say("Enable free cam first.");
    if (state.recording || state.previewing || state.playback) return;
    if (state.take.length < 2) return say("No take recorded.");

    state.playback = { samples: state.take, start: Date.now() };
};

export const stepPlayback = (cam: CameraMp) => {
    const { samples, start } = state.playback!;
    const elapsed = Date.now() - start;
    const total = samples[samples.length - 1].t;

    const pose = poseAt(samples, elapsed);
    state.camPos = pose.pos;
    state.camRot = pose.rot;
    applyCamera(cam);

    if (elapsed >= total) {
        state.playback = null;
        state.lastFrame = Date.now();
    }
    return { elapsed, total };
};

export const saveTake = () => {
    if (state.recording) return say("Stop recording first.");
    if (state.take.length < 2) return say("No take recorded.");

    const keys = simplify(state.take, state.tolPos, state.tolRot);
    for (let i = 0; i < keys.length - 1; i++) {
        const from = keys[i];
        const to = keys[i + 1];
        const ms = Math.max(1, Math.round(to.t - from.t));
        state.entries.push({ type: "shot", code: shotCode(from, to, ms) });
    }

    say(`Take saved as ${keys.length - 1} chained shot(s) (${state.take.length} samples -> ${keys.length} keyframes).`);
    sync();
};
