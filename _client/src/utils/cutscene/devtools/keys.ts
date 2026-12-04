import { KEY } from "./config";
import { commitActive, saveShot } from "./entries";
import { snapshotPose, toggleFreeCam } from "./freeCam";
import { cancelActive, snapActive } from "./items";
import { state } from "./state";
import { playTake, saveTake, toggleRecording } from "./take";
import { say } from "./utils";

export const setFromPose = () => {
    state.fromPose = snapshotPose();
    say("FROM pose set.");
};

export const setToPose = () => {
    state.toPose = snapshotPose();
    say("TO pose set.");
};

export const discardActive = () => {
    cancelActive();
    say("Active item discarded.");
};

const bindInFreeCam = (key: number, action: () => void) => {
    mp.keys.bind(key, true, () => {
        if (state.freeCam && !state.previewing) action();
    });
};

export const registerKeys = () => {
    mp.keys.bind(KEY.FREECAM, true, () => toggleFreeCam());

    bindInFreeCam(KEY.SET_FROM, setFromPose);
    bindInFreeCam(KEY.SET_TO, setToPose);
    bindInFreeCam(KEY.SAVE_SHOT, () => saveShot());
    bindInFreeCam(KEY.ROLL_RESET, () => { state.camRot.y = 0; });

    bindInFreeCam(KEY.REC_TOGGLE, toggleRecording);
    bindInFreeCam(KEY.TAKE_PLAY, playTake);
    bindInFreeCam(KEY.TAKE_SAVE, saveTake);

    bindInFreeCam(KEY.STEP_UP, () => { state.posStep = Math.min(state.posStep * 2, 10); });
    bindInFreeCam(KEY.STEP_DOWN, () => { state.posStep = Math.max(state.posStep / 2, 0.0025); });
    bindInFreeCam(KEY.COMMIT, commitActive);
    bindInFreeCam(KEY.CANCEL, discardActive);
    bindInFreeCam(KEY.SNAP, snapActive);
};
