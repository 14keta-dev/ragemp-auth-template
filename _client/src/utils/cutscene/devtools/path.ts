import { Pose, Sample, Vec } from "./types";
import { lerpAngle, wrap } from "./utils";

const copyPose = (p: Pose): Pose => ({ pos: { ...p.pos }, rot: { ...p.rot } });

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

export const poseAt = (samples: Sample[], t: number): Pose => {
    const first = samples[0];
    const last = samples[samples.length - 1];
    if (t <= first.t) return copyPose(first);
    if (t >= last.t) return copyPose(last);

    let i = 0;
    while (samples[i + 1].t < t) i++;
    const a = samples[i];
    const b = samples[i + 1];
    const f = (t - a.t) / (b.t - a.t || 1);

    return {
        pos: {
            x: lerp(a.pos.x, b.pos.x, f),
            y: lerp(a.pos.y, b.pos.y, f),
            z: lerp(a.pos.z, b.pos.z, f),
        },
        rot: {
            x: lerpAngle(a.rot.x, b.rot.x, f),
            y: lerpAngle(a.rot.y, b.rot.y, f),
            z: lerpAngle(a.rot.z, b.rot.z, f),
        },
    };
};

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const maxAngleDiff = (a: Vec, b: Vec) =>
    Math.max(Math.abs(wrap(a.x - b.x)), Math.abs(wrap(a.y - b.y)), Math.abs(wrap(a.z - b.z)));

export const simplify = (samples: Sample[], tolPos: number, tolRot: number): Sample[] => {
    if (samples.length < 3 || (tolPos <= 0 && tolRot <= 0)) return samples;

    const tp = Math.max(tolPos, 1e-6);
    const tr = Math.max(tolRot, 1e-6);
    const keep: boolean[] = new Array(samples.length).fill(false);
    keep[0] = keep[samples.length - 1] = true;

    const stack: [number, number][] = [[0, samples.length - 1]];
    while (stack.length) {
        const [i, j] = stack.pop()!;
        let worstError = 0;
        let worstIndex = -1;

        for (let k = i + 1; k < j; k++) {
            const expected = poseAt([samples[i], samples[j]], samples[k].t);
            const error = Math.max(
                distance(samples[k].pos, expected.pos) / tp,
                maxAngleDiff(samples[k].rot, expected.rot) / tr,
            );
            if (error > worstError) {
                worstError = error;
                worstIndex = k;
            }
        }

        if (worstIndex !== -1 && worstError > 1) {
            keep[worstIndex] = true;
            stack.push([i, worstIndex], [worstIndex, j]);
        }
    }

    return samples.filter((_, i) => keep[i]);
};
