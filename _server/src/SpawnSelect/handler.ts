import { randomSpawnPoint, type ApiCharacter, type SpawnOption } from "@/shared";
import { enterWorld } from "../CharacterSelect/spawn";

const pending = new Map<number, { character: ApiCharacter; options: SpawnOption[] }>();

function buildOptions(character: ApiCharacter): SpawnOption[] {
    const { x, y, z } = character.position;
    const neverSaved = x === 0 && y === 0 && z === 0;

    return [
        { type: "latest", position: neverSaved ? randomSpawnPoint() : character.position },
        { type: "random", position: randomSpawnPoint() },
    ];
}

export class SpawnSelectHandler {
    static open(player: PlayerMp, character: ApiCharacter) {
        pending.set(player.id, { character, options: buildOptions(character) });
        player.call("spawnSelect:open");
    }

    static init(player: PlayerMp) {
        const entry = pending.get(player.id);
        if (entry) player.call("spawnSelect:data", [JSON.stringify(entry.options)]);
    }

    static confirm(player: PlayerMp, type: unknown) {
        const entry = pending.get(player.id);
        const option = entry?.options.find((o) => o.type === type);
        if (!entry || !option) return;

        enterWorld(player, entry.character, option.position);
        pending.delete(player.id);
        player.call("spawnSelect:close");
    }

    static has(player: PlayerMp) {
        return pending.has(player.id);
    }

    static resync(player: PlayerMp) {
        player.call("spawnSelect:open");
    }

    static remove(player: PlayerMp) {
        pending.delete(player.id);
    }
}