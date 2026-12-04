import type { SpawnOption, SpawnType } from "@/shared";
import { setHudVisible } from "@/utils/hud";

type Vec = { x: number; y: number; z: number };

let camera: CameraMp | null = null;
let options: SpawnOption[] = [];
let hovered: SpawnType | null = null;
let pos: Vec, look: Vec, targetPos: Vec, targetLook: Vec;
let lastFrame = 0;

const lerp = (a: Vec, b: Vec, t: number): Vec => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
});

function overview() {
    const xs = options.map((o) => o.position.x);
    const ys = options.map((o) => o.position.y);
    const center = {
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
        z: 0,
    };
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 800);

    return { pos: { x: center.x, y: center.y - span * 0.6, z: span * 1.2 }, look: center };
}

function render() {
    if (!camera) return;

    const now = Date.now();
    const t = 1 - Math.exp((-(now - lastFrame) / 1000) * 3); // smooth, same speed at any FPS
    lastFrame = now;

    pos = lerp(pos, targetPos, t);
    look = lerp(look, targetLook, t);

    camera.setCoord(pos.x, pos.y, pos.z);
    camera.pointAtCoord(look.x, look.y, look.z);
    mp.game.streaming.setFocusArea(look.x, look.y, look.z, 0, 0, 0); // load the map there

    for (const { type, position: p } of options) {
        const active = type === hovered;
        const width = active ? 6 : 3;

        mp.game.graphics.drawMarker(
            1, p.x, p.y, p.z - 1, // 1 = cylinder
            0, 0, 0, 0, 0, 0,
            width, width, 1000,
            255, 255, 255, active ? 180 : 80,
            false, false, 2, false, null as any, null as any, false,
        );
    }
}

export function startSpawnCamera(list: SpawnOption[]) {
    stopSpawnCamera();
    if (list.length === 0) return;

    options = list;
    const start = overview();
    pos = targetPos = start.pos;
    look = targetLook = start.look;
    lastFrame = Date.now();

    camera = mp.cameras.new("spawnSelect", new mp.Vector3(pos.x, pos.y, pos.z), new mp.Vector3(0, 0, 0), 50);
    camera.pointAtCoord(look.x, look.y, look.z);
    camera.setActive(true);
    mp.game.cam.renderScriptCams(true, false, 0, true, false);

    mp.players.local.freezePosition(true);
    mp.game.graphics.transitionFromBlurred(500);
    setHudVisible(false);

    mp.events.add("render", render);
}

export function hoverSpawn(type: SpawnType | null) {
    if (!camera) return;

    hovered = type;
    const option = options.find((o) => o.type === type);

    if (!option) {
        ({ pos: targetPos, look: targetLook } = overview());
        return;
    }

    const { x, y, z } = option.position;
    targetPos = { x, y: y - 120, z: z + 150 };
    targetLook = { x, y, z: z + 10 };
}

export function stopSpawnCamera() {
    if (!camera) return;

    mp.events.remove("render", render);
    camera.destroy();
    camera = null;
    hovered = null;

    mp.game.cam.renderScriptCams(false, false, 0, true, false);
    mp.game.streaming.clearFocus();
    mp.players.local.freezePosition(false);
    setHudVisible(true);
}