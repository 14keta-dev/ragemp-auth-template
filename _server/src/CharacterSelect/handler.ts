import { randomSpawnPoint, type ApiCharacter } from "@/shared";
import { CharacterEditorServiceHandler } from "../CharacterCreation/CharacterEditorServiceHandler";
import { SpawnSelectHandler } from "../SpawnSelect/handler";
import { characterSelectConfig as config } from "./config";
import { enterWorld } from "./spawn";
import { CharacterSelectService } from "./service";
import { CharacterSelectBridge } from "./bridge";
import { AbuseGuard } from "./guard";

const services = new Map<number, CharacterSelectService>();

export class CharacterSelectHandler {
    static create(player: PlayerMp, characters: ApiCharacter[]) {
        services.get(player.id)?.dispose();

        const service = new CharacterSelectService(characters, {
            bridge: new CharacterSelectBridge(player),
            guard: new AbuseGuard({
                minIntervalMs: config.minActionIntervalMs,
                maxStrikes: config.maxStrikes,
            }),
            onPlay: (character) => {
                console.log("[spawn] onPlay -> opening spawn select");
                SpawnSelectHandler.open(player, character);
                CharacterSelectHandler.remove(player);
            },
            onCreate: () => CharacterSelectHandler.openCreator(player),
        });

        services.set(player.id, service);
        player.characterIds = service.characterIds;
        return service;
    }

    static add(player: PlayerMp, character: ApiCharacter) {
        const service = services.get(player.id) ?? CharacterSelectHandler.create(player, []);
        service.add(character);
        player.characterIds = service.characterIds;
        return service;
    }

    static async openCreator(player: PlayerMp) {
        try {
            const service = CharacterEditorServiceHandler.create(player, (created) => {
                CharacterSelectHandler.add(player, created);
                enterWorld(player, created, randomSpawnPoint());
                CharacterSelectHandler.remove(player);
            });
            service.init();
        } catch (e) {
            console.error("openCreator failed:", e);
        }
    }

    static get(player: PlayerMp) {
        return services.get(player.id);
    }

    static remove(player: PlayerMp) {
        services.get(player.id)?.dispose();
        services.delete(player.id);
    }
}