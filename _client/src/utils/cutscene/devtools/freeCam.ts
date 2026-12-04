import { CAM_FOV, CAM_SPEED, KEY, LOOK_SENS } from "./config";
import { state } from "./state";
import { Pose, Vec } from "./types";
import { clamp, dirFromRot, rad, say, toMpVector, wrap } from "./utils";

export const snapshotPose = (): Pose => ({ pos: { ...state.camPos }, rot: { ...state.camRot } });

const enableFreeCam = () => {
    const pos = mp.game.cam.getGameplayCoord();
    const rot = mp.game.cam.getGameplayRot(2);
    state.camPos = { x: pos.x, y: pos.y, z: pos.z };
    state.camRot = { x: rot.x, y: 0, z: rot.z };

    state.freeCam = mp.cameras.new("default", toMpVector(state.camPos), toMpVector(state.camRot), CAM_FOV);
    state.freeCam.setActive(true);
    mp.game.cam.renderScriptCams(true, false, 0, true, false);
    mp.players.local.freezePosition(true);
    state.lastFrame = Date.now();
    say("Free cam ON. /sc help for commands.");
};

const disableFreeCam = (cam: CameraMp) => {
    state.recording = false;
    state.playback = null;
    cam.setActive(false);
    cam.destroy();
    state.freeCam = null;
    mp.game.cam.renderScriptCams(false, false, 0, true, false);
    mp.game.streaming.clearFocus();
    mp.players.local.freezePosition(false);
    say("Free cam OFF.");
};

export const toggleFreeCam = (on?: boolean) => {
    const enable = on ?? !state.freeCam;
    if (enable && !state.freeCam) enableFreeCam();
    else if (!enable && state.freeCam) disableFreeCam(state.freeCam);
};

export const applyCamera = (cam: CameraMp) => {
    const { camPos, camRot } = state;
    cam.setCoord(camPos.x, camPos.y, camPos.z);
    cam.setRot(camRot.x, camRot.y, camRot.z, 2);
    mp.game.streaming.setFocusPosAndVel(camPos.x, camPos.y, camPos.z, 0, 0, 0);
};

export const updateLook = () => {
    if (mp.gui.cursor.visible) return;
    const { camRot } = state;
    camRot.z = wrap(camRot.z - mp.game.controls.getDisabledControlNormal(0, 1) * LOOK_SENS);
    camRot.x = clamp(camRot.x - mp.game.controls.getDisabledControlNormal(0, 2) * LOOK_SENS, -89, 89);
};

export const updateFlight = (dt: number) => {
    const { camPos, camRot } = state;
    const boost = mp.keys.isDown(KEY.SHIFT) ? 4 : mp.keys.isDown(KEY.CTRL) ? 0.25 : 1;
    const speed = CAM_SPEED * boost * dt;

    const forward = dirFromRot(camRot);
    const right: Vec = { x: Math.cos(rad(camRot.z)), y: Math.sin(rad(camRot.z)), z: 0 };
    const up: Vec = { x: 0, y: 0, z: 1 };

    const move = (dir: Vec, sign: number) => {
        camPos.x += dir.x * speed * sign;
        camPos.y += dir.y * speed * sign;
        camPos.z += dir.z * speed * sign;
    };

    if (mp.keys.isDown(KEY.W)) move(forward, 1);
    if (mp.keys.isDown(KEY.S)) move(forward, -1);
    if (mp.keys.isDown(KEY.D)) move(right, 1);
    if (mp.keys.isDown(KEY.A)) move(right, -1);
    if (mp.keys.isDown(KEY.E)) move(up, 1);
    if (mp.keys.isDown(KEY.Q)) move(up, -1);

    const rollStep = state.rotStep * dt * 4;
    if (mp.keys.isDown(KEY.ROLL_PLUS)) camRot.y = wrap(camRot.y + rollStep);
    if (mp.keys.isDown(KEY.ROLL_MINUS)) camRot.y = wrap(camRot.y - rollStep);
};

export const aimPoint = (ignore?: any): Vec | null => {
    const { camPos } = state;
    const d = dirFromRot(state.camRot);
    const start = toMpVector(camPos);
    const end = new mp.Vector3(camPos.x + d.x * 200, camPos.y + d.y * 200, camPos.z + d.z * 200);
    const hit = (mp.raycasting as any).testPointToPoint(start, end, ignore, 1 | 16);
    return hit ? { x: hit.position.x, y: hit.position.y, z: hit.position.z } : null;
};
