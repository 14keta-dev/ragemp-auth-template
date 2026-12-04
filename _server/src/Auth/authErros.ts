import type { ApiError } from "@/utils";
import { AuthText } from "./messages";

export type FailureKind = "rateLimited" | "forbidden" | "unavailable" | "rejected";

export interface AuthFailure {
    kind: FailureKind;
    message: string;
    countsAsFlood: boolean;
}

function forbiddenMessage(e: ApiError): string {
    const body = e.body;
    if (body && "duration" in body) {
        const duration = body.duration as number | null;
        return duration == null ? AuthText.suspendedPermanent : AuthText.suspendedFor(duration);
    }
    return e.message;
}

export function describeApiError(e: ApiError): AuthFailure {
    if (e.status === 429) {
        const retryAfter = Number(e.body?.retryAfter);
        return {
            kind: "rateLimited",
            message: Number.isFinite(retryAfter) && retryAfter > 0
                ? AuthText.waitAndRetry(retryAfter)
                : AuthText.rateLimited,
            countsAsFlood: false,
        };
    }

    if (e.isForbidden) {
        return { kind: "forbidden", message: forbiddenMessage(e), countsAsFlood: false };
    }
    if (e.isNetworkError || e.status >= 500) {
        return { kind: "unavailable", message: AuthText.generic, countsAsFlood: false };
    }
    const isGuess = e.isUnauthorized || (e.status === 400 && e.fieldErrors.length === 0);

    return {
        kind: "rejected",
        message: e.fieldErrors[0]?.message ?? e.message,
        countsAsFlood: isGuess,
    };
}