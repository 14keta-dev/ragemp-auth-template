import ObjectElement from "../../elements/objectElement";
import PedElement from "../../elements/pedElement";
import Scene from "../../scene";
import { TransactionCamera } from "../../switchFloatingSceneCamera";
import SwitchFloatingSceneCameraWithFade from "../../switchFloationgSceneCameraWithFade";
import {
    AUTH_CAMERA_SHOTS,
    AUTH_FADE_IN_MS,
    AUTH_FADE_OUT_MS,
    AUTH_PEDS,
    AUTH_PROPS,
    AUTH_SCENE_CENTER,
    AUTH_SCENE_TIME,
    SHOT_MS,
    type Pose,
    type Vec3,
} from "./data";


const vec = ([x, y, z]: Vec3) => new mp.Vector3(x, y, z);
const poseToVectors = ([x, y, z, rx, ry, rz]: Pose): [Vector3, Vector3] => [
    new mp.Vector3(x, y, z),
    new mp.Vector3(rx, ry, rz),
];

const transitions: TransactionCamera = AUTH_CAMERA_SHOTS.map(
    ([from, to]) => [poseToVectors(from), poseToVectors(to), SHOT_MS],
);

const camera = new SwitchFloatingSceneCameraWithFade(transitions, AUTH_FADE_IN_MS, AUTH_FADE_OUT_MS);

export const authScene = new Scene(vec(AUTH_SCENE_CENTER), camera, AUTH_SCENE_TIME);

for (const ped of AUTH_PEDS) {
    authScene.addElement(new PedElement({
        model: ped.model,
        position: vec(ped.position),
        rotation: new mp.Vector3(0, 0, ped.heading),
        animation: ped.animation && { dict: ped.animation[0], name: ped.animation[1] },
        scenarioName: ped.scenario,
    }));
}

for (const prop of AUTH_PROPS) {
    authScene.addElement(new ObjectElement({
        model: prop.model,
        position: vec(prop.position),
        rotation: vec(prop.rotation),
    }));
}