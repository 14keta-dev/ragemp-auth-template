import { BaseEventHandler, SpawnSelectServerEvents } from "@/shared";
import { SpawnSelectHandler } from "./handler";

BaseEventHandler.get(SpawnSelectServerEvents.Init).addHandler(
    (player: PlayerMp) => SpawnSelectHandler.init(player),
);

BaseEventHandler.get(SpawnSelectServerEvents.Confirm).addHandler(
    (player: PlayerMp, type: unknown) => SpawnSelectHandler.confirm(player, type),
);

mp.events.add("playerQuit", (player: PlayerMp) => SpawnSelectHandler.remove(player));