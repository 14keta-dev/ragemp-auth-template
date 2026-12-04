import { DEFAULT_SHOT_MS } from "./config";
import { Entry, Item, Playback, Pose, Sample, Vec } from "./types";

export const state = {
    // free camera
    freeCam: null as CameraMp | null,
    camPos: { x: 0, y: 0, z: 0 } as Vec,
    camRot: { x: 0, y: 0, z: 0 } as Vec, 
    lastFrame: Date.now(),
    previewing: false,

    // from -> to shot
    fromPose: null as Pose | null,
    toPose: null as Pose | null,
    shotDuration: DEFAULT_SHOT_MS,

    // take recorder
    recording: false,
    recStart: 0,
    lastSample: 0,
    take: [] as Sample[],
    playback: null as Playback | null,
    tolPos: 0.02, // meters
    tolRot: 0.5,  // degrees

    // ped / object editing
    active: null as Item | null,
    lastNudge: 0,
    posStep: 0.05,
    rotStep: 5,

    // saved output
    entries: [] as Entry[],
};
