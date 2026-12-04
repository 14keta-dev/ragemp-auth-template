import { MAX_FRAME_DT_MS } from "./config";

export class FrameLoop {
    private running = false;
    private last = 0;

    constructor(private readonly onFrame: (now: number, dt: number) => boolean) { }

    ensure() {
        if (this.running) return;
        this.running = true;
        this.last = Date.now();
        mp.events.add("render", this.tick);
    }

    stop() {
        if (!this.running) return;
        this.running = false;
        mp.events.remove("render", this.tick);
    }

    private tick = () => {
        const now = Date.now();
        const dt = Math.min(now - this.last, MAX_FRAME_DT_MS);
        this.last = now;

        if (!this.onFrame(now, dt)) this.stop();
    };
}