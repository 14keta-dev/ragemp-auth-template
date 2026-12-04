import { BaseEventHandler, CharacterEditorServerEvents } from "@/shared";
import { CharacterEditorServiceHandler } from "./CharacterEditorServiceHandler";
import { characterEditorConfig } from "./config";
import { readPayload } from "./payloade";

BaseEventHandler.get(CharacterEditorServerEvents.Save).addHandler(
    (
        player: PlayerMp,
        firstName: unknown,
        lastName: unknown,
        gender: unknown,
        data: unknown,
        age: unknown,
    ) => {
        const editor = CharacterEditorServiceHandler.get(player);
        if (!editor) return;

        editor
            .save({
                firstName,
                lastName,
                age,
                gender,
                data: readPayload(data, characterEditorConfig.maxPayloadChars),
            })
            .catch((error) => console.error("[characterEditor] save failed", error));
    },
);