import { Item, Pose, Vec } from "./types";
import { n } from "./utils";

const vec3 = (v: Vec) => `new mp.Vector3(${n(v.x)}, ${n(v.y)}, ${n(v.z)})`;

export const shotCode = (from: Pose, to: Pose, ms: number) =>
    `    [\n` +
    `        [${vec3(from.pos)}, ${vec3(from.rot)}],\n` +
    `        [${vec3(to.pos)}, ${vec3(to.rot)}],\n` +
    `        ${ms},\n` +
    `    ],`;

const animationLines = (it: Item) => {
    if (it.scenario) return `\n        scenarioName: '${it.scenario}',`;
    if (it.anim) {
        return (
            `\n        animation: {\n` +
            `            dict: '${it.anim.dict}',\n` +
            `            name: '${it.anim.name}'\n` +
            `        },`
        );
    }
    return "";
};

const pedCode = (it: Item) =>
    `    .addElement(new PedElement({\n` +
    `        position: ${vec3(it.pos)},\n` +
    `        rotation: ${vec3({ x: 0, y: 0, z: it.rot.z })},${animationLines(it)}\n` +
    `        model: '${it.model}'\n` +
    `    }))`;

const objectCode = (it: Item) =>
    `    .addElement(new ObjectElement({\n` +
    `        model: '${it.model}',\n` +
    `        position: ${vec3(it.pos)},\n` +
    `        rotation: ${vec3(it.rot)}\n` +
    `    }))`;

export const itemCode = (it: Item) => (it.kind === "ped" ? pedCode(it) : objectCode(it));
