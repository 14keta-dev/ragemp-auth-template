export const SPAWN_POINTS: { x: number, y: number, z: number, heading: number }[] = [
    { x: -2194.634033203125, y: 4279.59521484375, z: 49.176048278808594, heading: -177.88577270507812 },
    { x: -153.25750732421875, y: 6433.099609375, z: 31.915870666503906, heading: -141.14773559570312 },
    { x: 1530.17578125, y: 3772.47705078125, z: 34.5114631652832, heading: -149.9712677001953 }
]

export const randomSpawnPoint = () => SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
