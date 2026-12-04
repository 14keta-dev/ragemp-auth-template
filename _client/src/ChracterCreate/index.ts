import {
    BaseEventHandler,
    CreateCharApiEventNames as Api,
    CreateCharApiSave,
    CreateCharApiUpdateCategory,
    CreateCharApiUpdateData,
    CreateCharApiUpdateGender,
    DefaultCharacterType,
} from "@/shared";
import { $browser } from "@/utils";
import { setHudVisible } from "@/utils/hud";
import SceneHandler from "@/utils/cutscene/sceneHandler";
import rpc from "rage-rpc";
import { CharacterEditorService } from "./CharacterEditorService";
import { AUTH_POSITION } from "@/Auth/constatn";

const START_EVENT = "characterEditor::init";
const FINISH_EVENT = "characterEditor::finish";
const BLOCKED_CONTROL_GROUPS = [0, 1, 2];

let editor: CharacterEditorService | null = null;

const withEditor =
    <D>(fn: (editor: CharacterEditorService, data: D) => void) =>
        (data: D) => {
            if (editor) fn(editor, data);
        };


BaseEventHandler.get(START_EVENT).addHandler((jsonData: string) => {
    try {
        editor?.destroy();

        const service = new CharacterEditorService(JSON.parse(jsonData) as DefaultCharacterType);
        editor = service;

        SceneHandler.endScene();
        mp.game.graphics.transitionFromBlurred(0);

        service.init();

    } catch (e) {
        mp.console.logError(`[Editor] failed: ${e instanceof Error ? e.stack : String(e)}`);
    }
});

BaseEventHandler.get(FINISH_EVENT).addHandler(() => {
    if (!editor) return;

    void $browser.navigateTo({ to: "/" });

    editor.destroy();
    editor = null;

    $browser.enableCursor(false);
    setHudVisible(true);
});

rpc.register(Api.UpdateCategory, withEditor((e, d: CreateCharApiUpdateCategory) => e.changeCategory(d.categoryId)));
rpc.register(Api.UpdateGender, withEditor((e, d: CreateCharApiUpdateGender) => e.setGender(d.gender)));
rpc.register(Api.UpdateData, withEditor((e, d: CreateCharApiUpdateData) => e.update(d.type, d.data)));
rpc.register(Api.Save, withEditor((e, d: CreateCharApiSave) => e.save(d.firstName, d.lastName, d.age)));

mp.events.add("render", () => {
    if (!editor) return;

    mp.players.local.taskSetBlockingOfNonTemporaryEvents(true);
    BLOCKED_CONTROL_GROUPS.forEach((group) => mp.game.controls.disableAllControlActions(group));
});