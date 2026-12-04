import { KEY, NUDGE_INTERVAL_MS, PED_Z_OFFSET } from "./config";
import { aimPoint, toggleFreeCam } from "./freeCam";
import { state } from "./state";
import { Item, ItemExtra, ItemKind, Vec } from "./types";
import { dirFromRot, rad, say, sleep, toMpVector, waitFor, wrap } from "./utils";

const applyItem = (it: Item) => {
    if (it.dead || !it.entity) return;

    if (it.kind === "ped") {
        it.entity.setCoordsNoOffset(it.pos.x, it.pos.y, it.pos.z + PED_Z_OFFSET, false, false, false);
        it.entity.setHeading(it.rot.z);
    } else {
        it.entity.setCoordsNoOffset(it.pos.x, it.pos.y, it.pos.z, false, false, false);
        it.entity.setRotation(it.rot.x, it.rot.y, it.rot.z, 2, true);
    }
};

export const destroyEntity = (entity: any) => {
    try {
        if (entity) entity.destroy();
    } catch {
        /* already gone */
    }
};

export const playPedAnim = async (it: Item) => {
    const ped = it.entity;
    if (!ped || it.dead) return;
    ped.clearTasksImmediately();

    if (it.scenario) {
        ped.taskStartScenarioInPlace(it.scenario, 0, true);
        return;
    }
    if (it.anim) {
        const { dict, name } = it.anim;
        mp.game.streaming.requestAnimDict(dict);
        const loaded = await waitFor(() => mp.game.streaming.hasAnimDictLoaded(dict), 3000);
        if (!loaded) return say(`Anim dict '${dict}' failed to load.`);
        if (it.dead) return;
        ped.taskPlayAnim(dict, name, 8.0, -8.0, -1, 1, 0, false, false, false);
    }
};

const createPed = (hash: number, pos: Vec, heading: number) => {
    const ped = mp.peds.new(hash as any, new mp.Vector3(pos.x, pos.y, pos.z + PED_Z_OFFSET), heading, 0);
    ped.freezePosition(true);
    ped.setInvincible(true);
    ped.setCollision(false, false);
    ped.setBlockingOfNonTemporaryEvents(true);
    return ped;
};

const createObject = (hash: number, pos: Vec, rot: Vec) => {
    const obj = mp.objects.new(hash as any, toMpVector(pos), { rotation: toMpVector(rot), dimension: 0 });
    obj.freezePosition(true);
    obj.setCollision(false, false);
    return obj;
};

export const cancelActive = () => {
    if (!state.active) return;
    state.active.dead = true;
    destroyEntity(state.active.entity);
    state.active = null;
};

const spawnPosition = (): Vec => {
    const hit = aimPoint();
    if (hit) return hit;

    const { camPos } = state;
    const d = dirFromRot(state.camRot);
    return { x: camPos.x + d.x * 3, y: camPos.y + d.y * 3, z: camPos.z + d.z * 3 };
};

export const spawnItem = async (kind: ItemKind, model: string, extra: ItemExtra = {}) => {
    if (!state.freeCam) toggleFreeCam(true);
    cancelActive();

    const hash = mp.game.joaat(model);
    mp.game.streaming.requestModel(hash);
    const loaded = await waitFor(() => mp.game.streaming.hasModelLoaded(hash), 4000);
    if (!loaded) return say(`Model '${model}' failed to load (typo?).`);

    const pos = spawnPosition();
    const rot: Vec = kind === "ped" ? { x: 0, y: 0, z: wrap(state.camRot.z + 180) } : { x: 0, y: 0, z: 0 };
    const entity = kind === "ped" ? createPed(hash, pos, rot.z) : createObject(hash, pos, rot);
    const item: Item = { kind, model, pos, rot, entity, dead: false, ...extra };

    state.active = item;
    await sleep(50); 
    applyItem(item);
    if (kind === "ped") await playPedAnim(item);
    say(`${kind === "ped" ? "Ped" : "Object"} '${model}' spawned. Arrows/R/V move, J/L yaw, I/K pitch, O/U roll, F snap, X save, Z cancel.`);
};

export const snapActive = () => {
    const item = state.active;
    if (!item) return;

    const hit = aimPoint(item.entity);
    if (!hit) return say("Crosshair isn't pointing at anything.");
    item.pos = hit;
    applyItem(item);
};

const alignedAxes = () => {
    const fx = -Math.sin(rad(state.camRot.z));
    const fy = Math.cos(rad(state.camRot.z));
    const forward = Math.abs(fx) > Math.abs(fy) ? { x: Math.sign(fx), y: 0 } : { x: 0, y: Math.sign(fy) };
    const right = { x: forward.y, y: -forward.x };
    return { forward, right };
};

const keyAxis = (plus: number, minus: number) =>
    (mp.keys.isDown(plus) ? 1 : 0) - (mp.keys.isDown(minus) ? 1 : 0);

export const updateNudge = (now: number) => {
    const item = state.active;
    if (!item || item.dead || now - state.lastNudge <= NUDGE_INTERVAL_MS) return;

    const mod = mp.keys.isDown(KEY.SHIFT) ? 5 : mp.keys.isDown(KEY.CTRL) ? 0.2 : 1;
    const move = state.posStep * mod;
    const turn = state.rotStep * mod;

    const ahead = keyAxis(KEY.UP, KEY.DOWN);
    const side = keyAxis(KEY.RIGHT, KEY.LEFT);
    const lift = keyAxis(KEY.ITEM_UP, KEY.ITEM_DOWN);
    const yaw = keyAxis(KEY.YAW_PLUS, KEY.YAW_MINUS);
    const pitch = item.kind === "obj" ? keyAxis(KEY.PITCH_PLUS, KEY.PITCH_MINUS) : 0;
    const roll = item.kind === "obj" ? keyAxis(KEY.ROLL_OBJ_PLUS, KEY.ROLL_OBJ_MINUS) : 0;

    if (!ahead && !side && !lift && !yaw && !pitch && !roll) return;

    const { forward, right } = alignedAxes();
    item.pos.x += (forward.x * ahead + right.x * side) * move;
    item.pos.y += (forward.y * ahead + right.y * side) * move;
    item.pos.z += lift * move;
    if (yaw) item.rot.z = wrap(item.rot.z + yaw * turn);
    if (pitch) item.rot.x = wrap(item.rot.x + pitch * turn);
    if (roll) item.rot.y = wrap(item.rot.y + roll * turn);

    applyItem(item);
    state.lastNudge = now;
};
