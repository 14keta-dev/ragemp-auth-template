export type Vec = { x: number; y: number; z: number };

export type Pose = { pos: Vec; rot: Vec };

export interface Sample extends Pose {
    t: number;
}

export interface Playback {
    samples: Sample[];
    start: number;
}

export type ItemKind = "ped" | "obj";

export interface Animation {
    dict: string;
    name: string;
}

export interface Item {
    kind: ItemKind;
    model: string;
    pos: Vec;
    rot: Vec;
    anim?: Animation;
    scenario?: string;
    entity: any; // PedMp | ObjectMp
    dead: boolean;
}

export type ItemExtra = Partial<Pick<Item, "anim" | "scenario">>;

export interface Entry {
    type: "shot" | "element";
    code: string;
    entity?: any;
}
