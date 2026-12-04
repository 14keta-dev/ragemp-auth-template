import { BaseEventHandler } from "@/shared";

BaseEventHandler.get("pos:log").addHandler((player: PlayerMp) => {
    const { x, y, z } = player.position;

    console.log(`[Pos] ${player.name} x: ${x}, y: ${y}, z: ${z}, heading: ${player.heading}`);
})