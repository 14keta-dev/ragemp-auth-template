import { CharacterEditorServiceHandler } from "../CharacterCreation/CharacterEditorServiceHandler";
import { SpawnSelectHandler } from "../SpawnSelect/handler";
import { CharacterSelectHandler } from "./handler";

export type CharacterStage = "auth" | "select" | "spawn" | "creator" | "ingame";

export function stageOf(player: PlayerMp): CharacterStage {
    if (player.character) return "ingame";
    if (CharacterEditorServiceHandler.get(player)) return "creator";
    if (CharacterSelectHandler.get(player)) return "select";
    if (SpawnSelectHandler.has(player)) return "spawn";
    return "auth";
}
