import { BaseEventHandler, NotificationPositions, NotificationTypes } from "@/shared";
import { showNotify } from "./notify";


BaseEventHandler.get('notify:show')
    .addHandler((player: PlayerMp, type: NotificationTypes, text: string, duration: number, position: NotificationPositions, label?: string) => {
        showNotify(player, type, text, duration, position, label);
    }, 2);