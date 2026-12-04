import type { ApiCharacter } from "@/shared";
import { CharacterSelectHandler } from "./handler";

export function startCharacterFlow(player: PlayerMp, characters: ApiCharacter[]) {
    if (characters.length === 0) {
        CharacterSelectHandler.openCreator(player);
        return;
    }

    CharacterSelectHandler.create(player, characters).init();
}