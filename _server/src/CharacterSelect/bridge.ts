import { CharacterSelectClientEvents, NotificationPositions, NotificationTypes } from "@/shared";
import { showNotify } from "@/utils/notify/notify";

export class CharacterSelectBridge {
    private readonly player: PlayerMp;

    constructor(player: PlayerMp) {
        this.player = player;
    }

    get isOnline() {
        return mp.players.exists(this.player);
    }

    init(selectorJson: string) {
        if (this.isOnline) this.player.call(CharacterSelectClientEvents.Init, [selectorJson]);
    }

    close(entersGame = false) {
        if (!this.isOnline) return;
        if (entersGame) this.player.call(CharacterSelectClientEvents.Close, [true]);
        else this.player.call(CharacterSelectClientEvents.Close);
    }

    error(message: string) {
        if (!this.isOnline) return;
        showNotify(this.player, NotificationTypes.Error, message, 4, NotificationPositions.Bottom);
    }

    kick(reason: string) {
        if (this.isOnline) this.player.kick(reason);
    }
}