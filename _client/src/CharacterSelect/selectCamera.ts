import type Scene from "@/utils/cutscene/scene";
import { ZOOM } from "./config";
import { clamp01, easeInOutCubic, isFiniteVec, lerpPose } from "./math";
import { facePose } from "./facepose";
import { CamPose, SelectablePed } from "@/utils/cutscene/scene/characterSelect/scene";

type Tween = { from: CamPose; startedAt: number };

export class SelectCamera {
    private introDone = false;
    private destroyed = false;
    private rig: CameraMp | null = null;
    private current: CamPose | null = null;
    private tween: Tween | null = null;

    constructor(
        private readonly scene: Scene,
        private readonly peds: SelectablePed[],
        private overview: CamPose,
        private readonly selected: () => number | null,
    ) { }

    onIntroDone() {
        if (this.destroyed) return;
        this.introDone = true;
        this.retarget();
    }

    retarget() {
        if (this.destroyed || !this.introDone) return;
        if (!this.rig && this.selected() === null) return;

        if (!this.ensureRig() || !this.current) return;
        this.tween = { from: this.current, startedAt: Date.now() };
    }

    tick(now: number, dt: number): boolean {
        const rig = this.rig;
        if (!rig || !this.current || !mp.cameras.exists(rig)) return false;

        const target = this.targetPose();
        let pose: CamPose;
        let busy: boolean;

        if (this.tween) {
            const t = clamp01((now - this.tween.startedAt) / ZOOM.durationMs);
            pose = lerpPose(this.tween.from, target, easeInOutCubic(t));
            if (t >= 1) this.tween = null;
            busy = true;
        } else if (this.selected() !== null) {
            pose = lerpPose(this.current, target, 1 - Math.exp(-dt / ZOOM.followTauMs));
            busy = true;
        } else {
            pose = target;
            busy = false;
        }

        rig.setCoord(pose.pos.x, pose.pos.y, pose.pos.z);
        rig.setRot(pose.rot.x, pose.rot.y, pose.rot.z, 2);
        rig.setFov(pose.fov);
        this.current = pose;

        return busy;
    }

    destroy() {
        this.destroyed = true;
        this.rig = null;
        this.current = null;
        this.tween = null;
    }

    private ensureRig(): boolean {
        if (this.rig && mp.cameras.exists(this.rig)) return true;

        const o = this.overview;
        const cam = this.scene.takeOverCamera(
            new mp.Vector3(o.pos.x, o.pos.y, o.pos.z),
            new mp.Vector3(o.rot.x, o.rot.y, o.rot.z),
        );

        this.rig = cam;
        this.overview = { ...o, fov: cam.getFov() };
        this.current = this.overview;
        return true;
    }

    private targetPose(): CamPose {
        const id = this.selected();
        if (id === null) return this.overview;

        const entry = this.peds.find((p) => p.characterId === id);
        const ped = entry?.element.ped;
        if (!entry || !entry.element.isLoaded() || !ped || !mp.peds.exists(ped)) return this.overview;

        const pose = facePose(
            ped,
            this.overview.pos,
            entry.zoomElevation ?? ZOOM.defaultElevationDeg,
            entry.zoomSide ?? "overview",
        );

        return isFiniteVec(pose.pos) && isFiniteVec(pose.rot) ? pose : this.overview;
    }
}