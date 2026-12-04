import { itemCode, shotCode } from "./codegen";
import { cancelActive, destroyEntity } from "./items";
import { state } from "./state";
import { Entry } from "./types";
import { say } from "./utils";

export const countEntries = (type: Entry["type"]) => state.entries.filter(e => e.type === type).length;

const codeOf = (type: Entry["type"]) => state.entries.filter(e => e.type === type).map(e => e.code);

const buildOutput = () =>
    [
        "// ===== CAMERA SHOTS (items for the array in new SwitchFloatingSceneCameraWithFade([...])) =====",
        ...codeOf("shot"),
        "",
        "// ===== ELEMENTS (chain after your scene) =====",
        ...codeOf("element"),
    ].join("\n");

export const sync = () => {
    mp.events.callRemote("sceneCapture:sync", buildOutput());
};

export const dump = () => {
    sync();
    say("Dumped to the console (F8) and written to scene_capture.txt on the server.");
};

export const saveShot = (ms?: number) => {
    const { fromPose, toPose } = state;
    if (!fromPose || !toPose) return say("Set both poses first (1 = from, 2 = to).");

    const duration = ms ?? state.shotDuration;
    const code = shotCode(fromPose, toPose, duration);
    state.entries.push({ type: "shot", code });
    say(`Shot #${countEntries("shot")} saved (${duration} ms).`);
    sync();
};

export const commitActive = () => {
    const item = state.active;
    if (!item) return say("No active ped/object.");

    const code = itemCode(item);
    state.entries.push({ type: "element", code, entity: item.entity });
    say(`Saved ${item.kind} '${item.model}'.`);
    state.active = null;
    sync();
};

export const undo = () => {
    const entry = state.entries.pop();
    if (!entry) return say("Nothing to undo.");

    destroyEntity(entry.entity);
    say(`Removed last ${entry.type}.`);
    sync();
};

export const clearAll = () => {
    cancelActive();
    while (state.entries.length) destroyEntity(state.entries.pop()!.entity);
    state.fromPose = state.toPose = null;
    state.take = [];
    say("Cleared everything.");
    sync();
};
