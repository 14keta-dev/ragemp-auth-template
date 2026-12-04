
import { SpawnSelectApiEventNames, SpawnSelectServerEvents, type SpawnType } from "@/shared";
import rpc from "rage-rpc";
import { hoverSpawn } from "./Camera";

export function registerSpawnSelectCefBridge() {
    rpc.register(SpawnSelectApiEventNames.Ready, () =>
        mp.events.callRemote(SpawnSelectServerEvents.Init));

    rpc.register(SpawnSelectApiEventNames.Confirm, (type: SpawnType) =>
        mp.events.callRemote(SpawnSelectServerEvents.Confirm, type));

    rpc.register(SpawnSelectApiEventNames.Hover, (type: SpawnType | null) => hoverSpawn(type));
}