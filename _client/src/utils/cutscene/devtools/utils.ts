import { Vec } from "./types";

export const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export const waitFor = async (cond: () => boolean, timeoutMs: number): Promise<boolean> => {
    const end = Date.now() + timeoutMs;
    while (!cond()) {
        if (Date.now() > end) return false;
        await sleep(25);
    }
    return true;
};

export const say = (msg: string) => mp.gui.chat.push(`!{#4fc3f7}[SC]!{#ffffff} ${msg}`);

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const rad = (deg: number) => (deg * Math.PI) / 180;

export const wrap = (deg: number) => {
    let d = deg % 360;
    if (d > 180) d -= 360;
    if (d <= -180) d += 360;
    return d;
};

export const lerpAngle = (a: number, b: number, f: number) => wrap(a + wrap(b - a) * f);

export const dirFromRot = (r: Vec): Vec => ({
    x: -Math.sin(rad(r.z)) * Math.cos(rad(r.x)),
    y: Math.cos(rad(r.z)) * Math.cos(rad(r.x)),
    z: Math.sin(rad(r.x)),
});

export const n = (v: number) => String(parseFloat(v.toFixed(4)));

export const toMpVector = (v: Vec) => new mp.Vector3(v.x, v.y, v.z);
