
import { SelectablePed } from "@/utils/cutscene/scene/characterSelect/scene";
import { ALPHA_ACTIVE, ALPHA_IDLE, ALPHA_TAU_MS } from "./config";

export class PedFader {
    private readonly alpha = new Map<number, number>();
    private destroyed = false;

    constructor(
        private readonly peds: SelectablePed[],
        private readonly selected: () => number | null,
    ) {
        for (const entry of peds) void this.snapWhenLoaded(entry);
    }

    tick(dt: number): boolean {
        const k = 1 - Math.exp(-dt / ALPHA_TAU_MS);
        let busy = false;

        for (const { characterId, element } of this.peds) {
            const ped = element.ped;
            const cur = this.alpha.get(characterId);
            if (cur === undefined || !ped || !mp.peds.exists(ped)) continue; 

            const target = this.targetFor(characterId);
            const next = Math.abs(target - cur) < 1 ? target : cur + (target - cur) * k;

            this.alpha.set(characterId, next);
            ped.setAlpha(Math.round(next), false);
            if (next !== target) busy = true;
        }

        return busy;
    }

    destroy() {
        this.destroyed = true;
        this.alpha.clear();
    }

    private targetFor(characterId: number) {
        const sel = this.selected();
        return sel === null || characterId === sel ? ALPHA_ACTIVE : ALPHA_IDLE;
    }

    private async snapWhenLoaded({ characterId, element }: SelectablePed) {
        while (!element.isLoaded()) {
            await mp.game.waitAsync(100);
            if (this.destroyed) return;
        }

        const ped = element.ped;
        if (!ped || !mp.peds.exists(ped)) return;

        const target = this.targetFor(characterId);
        this.alpha.set(characterId, target);
        ped.setAlpha(target, false);
    }
}