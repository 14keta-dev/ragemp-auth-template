import { BaseEventHandler, type SpawnOption } from "@/shared";
import { $browser } from "@/utils";
import rpc from "rage-rpc";
import { navigate, safely } from "../Auth/utils";
import { startSpawnCamera, stopSpawnCamera } from "./Camera";

function onOpen() {
    mp.game.cam.doScreenFadeOut(0); // hide the world until the sky camera is ready
    safely("enableCursor", () => $browser.enableCursor(true));
    void navigate({ to: "/spawn-select" });
}

function onData(json: string) {
    try {
        const options: SpawnOption[] = JSON.parse(json);
        startSpawnCamera(options);
        rpc.callBrowsers("spawnSelect:data", options).catch((e) => mp.console.logError(`[spawn] ${e}`));
    } catch (e) {
        mp.console.logError(`[spawn] bad data: ${e}`);
    } finally {
        mp.game.cam.doScreenFadeIn(500);
    }
}

function onClose() {
    stopSpawnCamera();
    mp.game.cam.doScreenFadeIn(500); // in case data never arrived
    safely("enableCursor", () => $browser.enableCursor(false));
    void navigate({ to: "/" });
}

const SERVER_HANDLERS: Array<[event: string, handler: (...args: any[]) => void]> = [
    ["spawnSelect:open", onOpen],
    ["spawnSelect:data", onData],
    ["spawnSelect:close", onClose],
];

export function registerSpawnSelectServerEvents() {
    SERVER_HANDLERS.forEach(([event, handler], priority) =>
        BaseEventHandler.get(event).addHandler(handler, priority));
}