import { api } from "@/utils";
import type { CharacterEditorBridge } from "./CharacterEditorBridge";
import { characterEditorConfig } from "./config";
import { describeApiError } from "./errors";
import { messages } from "./messages";
import type { CharacterSaveInput } from "./schema";
import { validateCharacterSave } from "./validation/validateCharacterSave";
import { CharacterApi, CreatedCharacter } from "./charApi";
import { getDefaultCharacterJson } from "./default";

type Deps = {
    characters: CharacterApi;
    bridge: CharacterEditorBridge;
    onCreated: (created: CreatedCharacter) => void;
};

export class CharacterEditorService {
    private readonly player: PlayerMp;
    private readonly deps: Deps;
    private busy = false;
    private finished = false;
    private lastSaveAt = 0;
    private rejected = 0;

    constructor(player: PlayerMp, deps: Deps) {
        this.player = player;
        this.deps = deps;
    }

    init() {
        this.deps.bridge.init(getDefaultCharacterJson());
    }

    async save(input: CharacterSaveInput) {
        if (this.busy || this.finished || this.throttled()) return;

        if (!this.player.accountId || !api.hasToken(this.player)) {
            this.deps.bridge.error(messages.loginAgain);
            return;
        }

        const checked = validateCharacterSave(input);
        if (!checked.ok) {
            this.reject(checked.error, checked.issues);
            return;
        }

        const accountId = this.player.accountId;

        this.busy = true;
        try {
            const result = await this.deps.characters.create(this.player, checked.value);

            if (result.ok) {
                console.log(`[characterEditor] account ${accountId} created character ${result.data.id} (slot ${result.data.slot})`);
            }

            if (this.finished || !this.deps.bridge.isOnline) return;

            if (!result.ok) {
                const e = result.error;
                console.error(`[characterEditor] API error ${e.status}`, e.requestId, e.body ?? e.message);
                this.deps.bridge.error(describeApiError(e));
                return;
            }

            this.complete(result.data);
        } catch (error) {
            console.error("[characterEditor] unexpected error", error);
            this.deps.bridge.error(messages.somethingWentWrong);
        } finally {
            this.busy = false;
        }
    }

    dispose() {
        this.finished = true;
    }

    private complete(created: CreatedCharacter) {
        this.finished = true;
        this.deps.bridge.finish();

        try {
            this.deps.onCreated(created);
        } catch (error) {
            console.error("[characterEditor] onCreated failed", error);
        }
    }

    private reject(error: string, issues: string[]) {
        console.warn(`[characterEditor] account ${this.player.accountId} rejected save: ${issues.join("; ")}`);
        this.deps.bridge.error(error);

        if (++this.rejected >= characterEditorConfig.maxRejectedSaves) {
            this.player.kick(messages.kickReason);
        }
    }

    private throttled() {
        const now = Date.now();
        if (now - this.lastSaveAt < characterEditorConfig.minSaveIntervalMs) return true;
        this.lastSaveAt = now;
        return false;
    }
}