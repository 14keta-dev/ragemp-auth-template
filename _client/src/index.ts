import "rage-rpc";
import "@/utils";
import "@/Auth";
import "@/CharacterSelect";
import "@/ChracterCreate";
import "@/SpawnSelect"
import rpc from "rage-rpc";
import { $browser } from "@/utils";

$browser.init();

rpc.register("cef:log", (msg: string) => mp.console.logError(`[cef] ${msg}`));

rpc.register("cef:ready", () => {
    mp.events.callRemote("auth:startsession");
});