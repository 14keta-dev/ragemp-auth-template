import {
    AuthClientEvents,
    NotificationPositions,
    NotificationTypes,
    toSelectorData,
    type ApiCharacter,
} from "@/shared";
import { showNotify } from "@/utils/notify/notify";
import { authConfig } from "./config";
import { AuthText } from "./messages";

const CHARACTER_SELECT_INIT = "characterSelect::init";

export class AuthClientBridge {
    constructor(private readonly player: PlayerMp) { }

    get isAlive() {
        return mp.players.exists(this.player);
    }

    private call(event: string, ...args: unknown[]) {
        if (!this.isAlive) return;
        if (args.length) this.player.call(event, args);
        else this.player.call(event);
    }

    preset() { this.call(AuthClientEvents.Preset); }

    verifyRequired(email: string, cooldownSec: number) { this.call(AuthClientEvents.VerifyRequired, email, cooldownSec); }

    verified() { this.call(AuthClientEvents.Verified); }
    success() { this.call(AuthClientEvents.Success); }
    saveSession(token: string) { this.call(AuthClientEvents.SaveSession, token); }
    clearSession() { this.call(AuthClientEvents.ClearSession); }

    characterSelect(characters: ApiCharacter[]) {
        this.call(CHARACTER_SELECT_INIT, JSON.stringify(toSelectorData(characters)));
    }

    notifyError(message: string, label: string = AuthText.errorLabel) {
        if (!this.isAlive) return;
        showNotify(this.player, NotificationTypes.Error, message, 4, NotificationPositions.Bottom, label);
    }

    kickLater(reason: string, delayMs: number = authConfig.kickDelayMs) {
        setTimeout(() => {
            if (this.isAlive) this.player.kick(reason);
        }, delayMs);
    }
}