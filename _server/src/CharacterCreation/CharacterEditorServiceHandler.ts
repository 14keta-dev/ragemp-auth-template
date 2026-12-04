import { CharacterEditorBridge } from "./CharacterEditorBridge";
import { CharacterEditorService } from "./CharacterEditorService";
import { characterApi, CreatedCharacter } from "./charApi";

const services = new Map<number, CharacterEditorService>();

export class CharacterEditorServiceHandler {

    static create(player: PlayerMp, onCreated: (created: CreatedCharacter) => void) {
        services.get(player.id)?.dispose();

        const service = new CharacterEditorService(player, {
            characters: characterApi,
            bridge: new CharacterEditorBridge(player),
            onCreated: (created) => {
                CharacterEditorServiceHandler.remove(player);
                onCreated(created);
            },
        });

        services.set(player.id, service);
        return service;
    }

    static get(player: PlayerMp) {
        return services.get(player.id);
    }

    static remove(player: PlayerMp) {
        services.get(player.id)?.dispose();
        services.delete(player.id);
    }
}