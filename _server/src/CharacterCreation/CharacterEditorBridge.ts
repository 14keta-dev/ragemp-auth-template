import { showNotify } from "@/utils/notify/notify";
import { CharacterEditorClientEvents, NotificationPositions, NotificationTypes } from "@/shared";

export class CharacterEditorBridge {
    private readonly player: PlayerMp;

    constructor(player: PlayerMp) {
        this.player = player;
    }

    get isOnline() {
        return mp.players.exists(this.player);
    }

    init(defaultsJson: string) {
        if (this.isOnline) this.player.call(CharacterEditorClientEvents.Init, [defaultsJson]);
    }

    finish() {
        if (this.isOnline) this.player.call(CharacterEditorClientEvents.Finish);
    }

    error(message: string) {
        if (!this.isOnline) return;
        showNotify(this.player, NotificationTypes.Error, message, 4, NotificationPositions.Bottom);
    }
}