export type SpawnType = "latest" | "random" | "home" | "fraction";

export type SpawnOption = {
    type: SpawnType;
    position: { x: number; y: number; z: number; heading: number };
};