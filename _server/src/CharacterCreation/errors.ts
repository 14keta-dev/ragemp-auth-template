import type { ApiError } from "@/utils";
import { messages } from "./messages";

export function describeApiError(e: ApiError): string {
    if (e.isNetworkError || e.status >= 500) return messages.somethingWentWrong;
    if (e.status === 429) return messages.tooManyAttempts;
    if (e.isUnauthorized) return messages.sessionExpired;

    return e.fieldErrors[0]?.message ?? e.message;
}