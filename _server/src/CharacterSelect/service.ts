import { toSelectorData, type ApiCharacter } from "@/shared";
import { characterSelectConfig as config } from "./config";
import { messages } from "./messages";
import { CharacterSelectBridge } from "./bridge";
import { AbuseGuard } from "./guard";

type Deps = {
    bridge: CharacterSelectBridge;
    guard: AbuseGuard;
    onPlay: (character: ApiCharacter) => void;
    onCreate: () => void;
};

export class CharacterSelectService {
    private characters: ApiCharacter[];
    private readonly deps: Deps;
    private disposed = false;

    constructor(characters: ApiCharacter[], deps: Deps) {
        this.characters = [...characters];
        this.deps = deps;
    }

    get characterIds() {
        return this.characters.map((c) => c.id);
    }

    add(character: ApiCharacter) {
        this.characters = [...this.characters.filter((c) => c.id !== character.id), character];
    }

    init() {
        const sendable = this.characters.filter(
            (c) => Number.isInteger(c.slot) && c.slot >= 0 && c.slot < config.maxCharacters,
        );
        if (sendable.length !== this.characters.length) {
            console.warn("[characterSelect] dropped characters with an invalid slot from the list");
        }

        this.deps.bridge.init(JSON.stringify(toSelectorData(sendable)));
    }

    play(characterId: unknown) {
        if (this.disposed || this.deps.guard.tooSoon()) return;

        const character = this.characters.find((c) => c.id === characterId);
        if (!character) {
            this.strike(`play: id ${String(characterId).slice(0, 20)} is not in this account's list`);
            return;
        }

        this.deps.bridge.close(true); // close before spawn select opens

        try {
            this.deps.onPlay(character);
        } catch (error) {
            console.error("[characterSelect] entering the game failed", error);
            this.deps.bridge.error(messages.somethingWentWrong);
            this.init(); // bring character select back
        }
    }

    create() {
        if (this.disposed || this.deps.guard.tooSoon()) return;

        if (this.characters.length >= config.maxCharacters) {
            this.deps.bridge.error(messages.limitReached);
            return;
        }

        this.deps.bridge.close();
        this.deps.onCreate();
    }

    dispose() {
        this.disposed = true;
    }

    private strike(reason: string) {
        console.warn(`[characterSelect] ${reason}`);
        if (this.deps.guard.strike()) this.deps.bridge.kick(messages.kickReason);
    }
}