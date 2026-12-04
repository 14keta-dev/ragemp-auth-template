import { CamPose, ZoomSide } from "@/utils/cutscene/scene/characterSelect/scene";
import { ZOOM } from "./config";
import { deg, rad, Vec } from "./math";

function horizontalDirection(ped: PedMp, head: Vec, overviewPos: Vec, side: ZoomSide): [number, number] {
    let x: number;
    let y: number;

    if (side === "overview") {
        x = overviewPos.x - head.x;
        y = overviewPos.y - head.y;
    } else {
        const h = rad(ped.getHeading());
        const forward: [number, number] = [-Math.sin(h), Math.cos(h)];
        const right: [number, number] = [Math.cos(h), Math.sin(h)];

        [x, y] =
            side === "front" ? forward :
                side === "right" ? right :
                    [-right[0], -right[1]];
    }

    const len = Math.hypot(x, y) || 1;
    return [x / len, y / len];
}


export function facePose(ped: PedMp, overviewPos: Vec, elevationDeg: number, side: ZoomSide): CamPose {
    const h = ped.getBoneCoords(ZOOM.headBone, 0, 0, 0);
    const head: Vec = { x: h.x, y: h.y, z: h.z + ZOOM.faceZOffset };

    const [hx, hy] = horizontalDirection(ped, head, overviewPos, side);
    const elev = rad(elevationDeg);
    const dx = hx * Math.cos(elev);
    const dy = hy * Math.cos(elev);
    const dz = Math.sin(elev);

    return {
        pos: {
            x: head.x + dx * ZOOM.distance,
            y: head.y + dy * ZOOM.distance,
            z: head.z + dz * ZOOM.distance,
        },
        rot: { x: deg(Math.asin(-dz)), y: 0, z: deg(Math.atan2(dx, -dy)) },
        fov: ZOOM.fov,
    };
}