import { BaseEventHandler } from "@/shared";
import SceneHandler from "@/utils/cutscene/sceneHandler";
import { $browser } from "@/utils";
import rpc from "rage-rpc";
import { AUTH_POSITION, BLUR_MS } from "./constatn";
import { navigate, safely } from "./utils";
import { authScene } from "@/utils/cutscene/scene/auth/scene";
import { setHudVisible } from "@/utils/hud";

let presetApplied = false;

function setupAuthWorld() {
    mp.game.graphics.transitionToBlurred(BLUR_MS);
    setHudVisible(false)
    mp.players.local.position = AUTH_POSITION;
}

function onClientPreset() {
    const first = !presetApplied;
    presetApplied = true;

    if (first) setupAuthWorld();
    safely("enableCursor", () => $browser.enableCursor(true));

    void navigate({
        to: "/auth",
    });

    if (first) SceneHandler.startScene(authScene);
}

function onSuccess() {
    presetApplied = false;
    void navigate({ to: "/" });
    mp.game.graphics.transitionFromBlurred(BLUR_MS);
}

const onVerifyRequired = (email: string, cooldown: number) =>
    void navigate({ to: "/auth/verify", state: { email, cooldown } });

const onVerified = () =>
    void navigate({ to: "/auth", state: { verified: true } });

function onSaveSession(token: string) {
    rpc.callBrowsers("auth:saveSession", { token }).catch(() => { });
    mp.game.graphics.transitionToBlurred(BLUR_MS);
}

const onClearSession = () =>
    void rpc.callBrowsers("auth:clearSession").catch(() => { });

const SERVER_HANDLERS: Array<[event: string, handler: (...args: any[]) => void]> = [
    ["auth:clientpreset", onClientPreset],
    ["auth:success", onSuccess],
    ["auth:verifyRequired", onVerifyRequired],
    ["auth:verified", onVerified],
    ["auth:saveSession", onSaveSession],
    ["auth:clearSession", onClearSession],
];

export function registerAuthServerEvents() {
    SERVER_HANDLERS.forEach(([event, handler], priority) =>
        BaseEventHandler.get(event).addHandler(handler, priority));
}