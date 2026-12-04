import { authConfig } from "./config";

export function parseJson<T extends object>(json: unknown): Partial<T> | null {
    if (typeof json !== "string" || json.length > authConfig.maxPayloadChars) return null;
    try {
        const value: unknown = JSON.parse(json);
        return value && typeof value === "object" && !Array.isArray(value) ? (value as Partial<T>) : null;
    } catch {
        return null;
    }
}
export const asString = (value: unknown): string => (typeof value === "string" ? value : "");