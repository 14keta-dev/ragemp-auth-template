import { CamPose } from "@/utils/cutscene/scene/characterSelect/scene";
export type Vec = { x: number; y: number; z: number };


export const deg = (r: number) => (r * 180) / Math.PI;
export const rad = (d: number) => (d * Math.PI) / 180;
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpAngle = (a: number, b: number, t: number) =>
    a + ((((b - a) % 360) + 540) % 360 - 180) * t;
export const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const isFiniteVec = (v: Vec) =>
    Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);

export const lerpPose = (a: CamPose, b: CamPose, t: number): CamPose => ({
    pos: { x: lerp(a.pos.x, b.pos.x, t), y: lerp(a.pos.y, b.pos.y, t), z: lerp(a.pos.z, b.pos.z, t) },
    rot: { x: lerpAngle(a.rot.x, b.rot.x, t), y: lerpAngle(a.rot.y, b.rot.y, t), z: lerpAngle(a.rot.z, b.rot.z, t) },
    fov: lerp(a.fov, b.fov, t),
});