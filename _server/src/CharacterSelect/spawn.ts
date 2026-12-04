import type { ApiCharacter } from "@/shared";
import { characterSelectConfig as config } from "./config";
import { applyAppearance } from "./appearence";

const MODELS = { male: "mp_m_freemode_01", female: "mp_f_freemode_01" } as const;

type Spawn = { x: number; y: number; z: number; heading: number };

const isSpawn = (p: unknown): p is Spawn =>
    typeof p === "object" &&
    p !== null &&
    (["x", "y", "z", "heading"] as const).every((k) => Number.isFinite((p as Record<string, unknown>)[k]));

export function enterWorld(player: PlayerMp, character: ApiCharacter, spawnOverride?: Spawn) {
    const stat = (value: unknown, min: number, fallback: number) =>
        typeof value === "number" && Number.isFinite(value) && value >= min
            ? Math.min(value, 100)
            : fallback;

    const spawn =
        spawnOverride ?? (isSpawn(character.position) ? character.position : config.fallbackSpawn);

    player.model = mp.joaat(MODELS[character.appearance.sex]);
    applyAppearance(player, character.appearance);
    player.position = new mp.Vector3(spawn.x, spawn.y, spawn.z);
    player.heading = spawn.heading;
    player.health = stat(character.health, 1, 100);
    player.armour = stat(character.armor, 0, 0)

    player.character = {
        id: character.id,
        slot: character.slot,
        name: character.appearance.name,
        surname: character.appearance.surname,
        sex: character.appearance.sex,
    };
}