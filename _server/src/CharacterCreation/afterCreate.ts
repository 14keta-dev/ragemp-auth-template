import { enterWorld } from "@/CharacterSelect/spawn";
import { CreatedCharacter } from "./charApi";
import { randomSpawnPoint } from "@/shared";

export function afterCharacterCreated(player: PlayerMp, created: CreatedCharacter) {
    player.characterIds = [...(player.characterIds ?? []), created.id];
    enterWorld(player, created, randomSpawnPoint());
}