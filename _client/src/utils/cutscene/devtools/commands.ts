import { clearAll, commitActive, dump, saveShot, undo } from "./entries";
import { toggleFreeCam } from "./freeCam";
import { playPedAnim, spawnItem } from "./items";
import { discardActive, setFromPose, setToPose } from "./keys";
import { previewShot } from "./preview";
import { state } from "./state";
import { playTake, saveTake, toggleRecording } from "./take";
import { say } from "./utils";

const HELP = [
    "/sc free                      toggle free cam (F6)",
    "/sc from | /sc to             store camera pose (1 / 2)",
    "/sc dur <ms>                  default shot duration",
    "/sc shot [ms]                 save shot (3)",
    "/sc preview [ms]              play the from->to interpolation",
    "/sc rec                       start/stop recording a take (4)",
    "/sc take play | save          play / save the take (5 / 6)",
    "/sc take tol <m> <deg>        simplify tolerance (0 0 = keep every sample)",
    "/sc ped <model> [dict name]   spawn ped with animation",
    "/sc ped <model> -s <SCENARIO> spawn ped with scenario",
    "/sc anim <dict> <name>        change animation of the active ped",
    "/sc obj <model>               spawn object",
    "/sc save | /sc cancel         save / discard active item (X / Z)",
    "/sc step <m> | /sc rot <deg>  nudge step sizes",
    "/sc undo | /sc clear          remove last saved / everything",
    "/sc dump                      print all code to console + server file",
];

const numberArg = (arg?: string): number | undefined => (arg && !isNaN(+arg) ? +arg : undefined);

const optionalMs = (arg?: string) => {
    const ms = numberArg(arg);
    return ms === undefined ? undefined : Math.floor(ms);
};

const requireFreeCam = (action: () => void) => {
    if (!state.freeCam) return say("Enable free cam first.");
    action();
};

const setDuration = ([value]: string[]) => {
    const ms = numberArg(value);
    if (ms === undefined) return say("Usage: /sc dur <ms>");
    state.shotDuration = Math.max(100, Math.floor(ms));
    say(`Shot duration = ${state.shotDuration} ms.`);
};

const takeCommand = ([action, meters, degrees]: string[]) => {
    if (action === "play") return playTake();
    if (action === "save") return saveTake();
    if (action !== "tol") return say("Usage: /sc take play | save | tol <m> <deg>");

    if (isNaN(+meters) || isNaN(+degrees)) return say("Usage: /sc take tol <meters> <degrees>");
    state.tolPos = Math.max(0, +meters);
    state.tolRot = Math.max(0, +degrees);
    say(`Tolerance = ${state.tolPos} m / ${state.tolRot}\u00B0.`);
};

const pedCommand = ([model, first, second]: string[]) => {
    if (!model) return say("Usage: /sc ped <model> [dict name | -s SCENARIO]");
    if (first === "-s" && second) spawnItem("ped", model, { scenario: second });
    else if (first && second) spawnItem("ped", model, { anim: { dict: first, name: second } });
    else spawnItem("ped", model);
};

const animCommand = ([first, second]: string[]) => {
    const ped = state.active;
    if (!ped || ped.kind !== "ped") return say("No active ped.");

    if (first === "-s" && second) {
        ped.scenario = second;
        ped.anim = undefined;
    } else if (first && second) {
        ped.anim = { dict: first, name: second };
        ped.scenario = undefined;
    } else {
        return say("Usage: /sc anim <dict> <name>   or   /sc anim -s <SCENARIO>");
    }
    playPedAnim(ped);
};

const objCommand = ([model]: string[]) => {
    if (!model) return say("Usage: /sc obj <model>");
    spawnItem("obj", model);
};

const setMoveStep = ([value]: string[]) => {
    const meters = numberArg(value);
    if (meters === undefined) return say("Usage: /sc step <meters>");
    state.posStep = Math.max(0.001, meters);
    say(`Move step = ${state.posStep} m.`);
};

const setRotStep = ([value]: string[]) => {
    const degrees = numberArg(value);
    if (degrees === undefined) return say("Usage: /sc rot <degrees>");
    state.rotStep = Math.max(0.1, degrees);
    say(`Rotation step = ${state.rotStep}\u00B0.`);
};

const COMMANDS: Record<string, (args: string[]) => void> = {
    help: () => HELP.forEach(line => mp.gui.chat.push(`!{#aaaaaa}${line}`)),
    free: () => toggleFreeCam(),
    from: () => requireFreeCam(setFromPose),
    to: () => requireFreeCam(setToPose),
    dur: setDuration,
    shot: ([ms]) => saveShot(optionalMs(ms)),
    preview: ([ms]) => previewShot(optionalMs(ms)),
    rec: () => toggleRecording(),
    take: takeCommand,
    ped: pedCommand,
    anim: animCommand,
    obj: objCommand,
    save: () => commitActive(),
    cancel: () => discardActive(),
    step: setMoveStep,
    rot: setRotStep,
    undo: () => undo(),
    clear: () => clearAll(),
    dump: () => dump(),
};

export const registerCommands = () => {
    mp.events.add("playerCommand", (input: string) => {
        const [root, sub = "help", ...args] = input.trim().split(/\s+/);
        if (root?.toLowerCase() !== "sc") return;

        const name = sub.toLowerCase();
        if (!Object.prototype.hasOwnProperty.call(COMMANDS, name)) return say("Unknown subcommand. /sc help");
        COMMANDS[name](args);
    });
};
