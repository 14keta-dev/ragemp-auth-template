
import { BaseEventHandler, CharacterSelectorDataType } from "@/shared";
import { $browser } from "@/utils";
import { setHudVisible } from "@/utils/hud";
import SceneHandler from "@/utils/cutscene/sceneHandler";
import rpc from "rage-rpc";
import { BLUR_MS } from "@/Auth/constatn";
import { navigate } from "@/Auth/utils";
import { CharacterSelectService } from "@/CharacterSelect/CharacterSelectService";

let service: CharacterSelectService | null = null;

const toCard = (c: CharacterSelectorDataType) => ({
    characterId: c.characterId,
    slot: c.slot,
    level: c.level,
    name: c.name,
    surname: c.surname,
    cash: c.cash,
    bank: c.bank,
});

function parsePayload(json: string): CharacterSelectorDataType[] | null {
    try {
        return JSON.parse(json);
    } catch (e) {
        mp.console.logError(`[charselect] bad payload: ${e}`);
        return null;
    }
}

function close(entersGame?: boolean) {
    service?.destroy();
    service = null;
    $browser.enableCursor(false);

    if (entersGame) {
        SceneHandler.endScene();

        mp.game.cam.doScreenFadeIn(0);
        setHudVisible(true);
    }

    void navigate({ to: "/" });
}

BaseEventHandler.get("characterSelect::init").addHandler((jsonData: string) => {
    const data = parsePayload(jsonData);
    if (!data) return;

    service?.destroy();
    service = new CharacterSelectService(data);
    service.init();

    $browser.enableCursor(true);

    void navigate({ to: "/character-select", state: { characters: data.map(toCard) } });
}, 10);

BaseEventHandler.get("characterSelect::close").addHandler(close, 11);

rpc.register("characterSelect::select", (characterId: number | null) => service?.select(characterId));

rpc.register("characterSelect::play", (characterId: number) =>
    mp.events.callRemote("characterSelect::play", characterId));

rpc.register("characterSelect::create", () => mp.events.callRemote("characterSelect::create"));