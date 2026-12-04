export class AbuseGuard {
    private readonly minIntervalMs: number;
    private readonly maxStrikes: number;
    private lastAt = 0;
    private strikes = 0;

    constructor(options: { minIntervalMs: number; maxStrikes: number }) {
        this.minIntervalMs = options.minIntervalMs;
        this.maxStrikes = options.maxStrikes;
    }

    tooSoon(now = Date.now()): boolean {
        if (now - this.lastAt < this.minIntervalMs) return true;
        this.lastAt = now;
        return false;
    }

    strike(): boolean {
        return ++this.strikes >= this.maxStrikes;
    }
}