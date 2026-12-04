import { BaseEventHandler, CharacterSelectServerEvents } from "@/shared";
import { CharacterEditorServiceHandler } from "../CharacterCreation/CharacterEditorServiceHandler";
import { stageOf } from "./stage";
import { CharacterSelectHandler } from "./handler";

const activeSelect = (player: PlayerMp) =>
    stageOf(player) === "select" ? CharacterSelectHandler.get(player) : undefined;

BaseEventHandler.get(CharacterSelectServerEvents.Play).addHandler(
    (player: PlayerMp, characterId: unknown) => activeSelect(player)?.play(characterId),
);

BaseEventHandler.get(CharacterSelectServerEvents.Create).addHandler(
    (player: PlayerMp) => activeSelect(player)?.create(),
);