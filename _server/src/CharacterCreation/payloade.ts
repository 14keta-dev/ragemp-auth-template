
export function readPayload(data: unknown, maxChars: number): unknown {
    if (typeof data !== "string") return data;
    if (data.length > maxChars) return null;

    try {
        return JSON.parse(data);
    } catch {
        return null;
    }
}