import { CharacterEditorServiceHandler } from "@/CharacterCreation/CharacterEditorServiceHandler";
import { CharacterSelectHandler } from "@/CharacterSelect/handler";
import { BaseEventHandler } from "@/shared";
import { api } from "@/utils";

function savePosition(player: PlayerMp) {
    if (!player.character) return; // still in auth, select or creator

    const characterId = player.character.id;
    const { x, y, z } = player.position;
    const heading = player.heading;
    const health = player.health;
    const armour = player.armour;

    api.put(`/server/${characterId}/position`, { x, y, z, heading, health, armour }).catch((error) => {
        console.error(`[quit] failed to save position for character ${characterId}:`, error.message);
    });
}

BaseEventHandler.get("playerQuit").addHandler((player: PlayerMp) => {
    savePosition(player);
    CharacterSelectHandler.remove(player);
    CharacterEditorServiceHandler.remove(player);
}, 0);