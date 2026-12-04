import * as fs from "fs";
import * as path from "path";
import { env } from "../env";

const MAX_LENGTH = 500_000;

const backedUp = new Set<PlayerMp>();

const outputFile = (player: PlayerMp) => {
    const safeName = player.socialClub.replace(/[^a-zA-Z0-9_-]/g, "_");
    return path.join(process.cwd(), `scene_capture_${safeName}.txt`);
};

mp.events.add("sceneCapture:sync", (player: PlayerMp, text: unknown) => {
    if (env.NODE_ENV === "development") return;
    if (typeof text !== "string" || text.length > MAX_LENGTH) return;

    try {
        const file = outputFile(player);
        if (!backedUp.has(player)) {
            if (fs.existsSync(file)) {
                fs.copyFileSync(file, file.replace(/\.txt$/, `_${Date.now()}.txt`));
            }
            backedUp.add(player);
        }
        fs.writeFileSync(file, text, "utf8");
    } catch (e) {
        console.error("[SceneCapture] failed to write file:", e);
    }
});

mp.events.add("playerQuit", (player: PlayerMp) => {
    backedUp.delete(player);
});