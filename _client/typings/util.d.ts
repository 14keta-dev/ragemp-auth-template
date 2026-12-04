declare module "util" {
    interface InspectOptions {
        colors?: boolean;
        breakLength?: number;
        depth?: number | null;
        compact?: boolean | number;
        showHidden?: boolean;
        maxArrayLength?: number | null;
        maxStringLength?: number | null;
        sorted?: boolean;
    }

    export function inspect(value: unknown, options?: InspectOptions): string;
    export function format(format?: unknown, ...args: unknown[]): string;

    const util: {
        inspect: typeof inspect;
        format: typeof format;
    };
    export default util;
}