export type Parsed<T> = { ok: true; value: T } | { ok: false; issues: string[] };

export const ok = <T>(value: T): Parsed<T> => ({ ok: true, value });
export const bad = (...issues: string[]): Parsed<never> => ({ ok: false, issues });

export const issuesOf = (...results: Parsed<unknown>[]): string[] =>
    results.flatMap((r) => (r.ok ? [] : r.issues));

export const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

export const preview = (v: unknown): string => {
    const text = typeof v === "string" ? JSON.stringify(v) : String(v);
    return text.length > 40 ? `${text.slice(0, 40)}...` : text;
};

export type NumberRule = { test: (v: unknown) => v is number; expects: string };

export const range = (min: number, max: number): NumberRule => ({
    test: (v: unknown): v is number =>
        typeof v === "number" && Number.isFinite(v) && v >= min && v <= max,
    expects: `${min}..${max}`,
});

export const int = (min: number, max: number): NumberRule => {
    const inRange = range(min, max);
    return {
        test: (v: unknown): v is number => inRange.test(v) && Number.isInteger(v),
        expects: `integer ${min}..${max}`,
    };
};

export const oneOf = (list: readonly number[]): NumberRule => ({
    test: (v: unknown): v is number => typeof v === "number" && list.includes(v),
    expects: `one of [${list.join(", ")}]`,
});

export function readNumbers<K extends string>(
    section: string,
    raw: unknown,
    spec: Record<K, NumberRule>,
): Parsed<Record<K, number>> {
    if (!isRecord(raw)) return bad(`${section}: expected an object, got ${preview(raw)}`);

    const value = {} as Record<K, number>;
    const issues: string[] = [];

    for (const key of Object.keys(spec) as K[]) {
        const rule = spec[key];
        const field = raw[key];
        if (rule.test(field)) value[key] = field;
        else issues.push(`${section}.${key}=${preview(field)} (expected ${rule.expects})`);
    }

    return issues.length > 0 ? bad(...issues) : ok(value);
}