import { NotificationPositions, NotificationTypes, NotifyApi } from "@/shared";
import rpc from "rage-rpc"

export function showNotify(
    player: PlayerMp,
    type: NotificationTypes,
    text: string,
    duration: number = 4,
    position: NotificationPositions = NotificationPositions.TopRight,
    label: string = type,
) {
    rpc.callBrowsers(player, "executeRpc", NotifyApi.show({
        position,
        duration,
        text,
        type,
        label,
    }));
}