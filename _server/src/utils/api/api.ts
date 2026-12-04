import { env } from "../env";
import fetch, { Response } from "node-fetch";

const BASE_URL = (env.API_URL ?? "http://127.0.0.1:3000").replace(/\/+$/, "");
const SERVER_KEY = env.SERVER_KEY ?? "";
const DEFAULT_TIMEOUT_MS = 10_000;

if (SERVER_KEY.length < 32) {
    throw new Error("SERVER_KEY env var must be set (at least 32 characters)");
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type QueryValue = string | number | boolean | null | undefined;

export type ApiErrorBody = {
    statusCode: number;
    error: string;
    message: string;
    requestId?: string;
    errors?: { field: string; message: string }[];
    duration?: number | null;
    suspendedUntil?: string;
    [key: string]: unknown;
};

export interface RequestOptions {
    player?: PlayerMp;
    token?: string;
    query?: Record<string, QueryValue>;
    timeoutMs?: number;
}

export class ApiError extends Error {
    constructor(
        readonly status: number,
        readonly body: ApiErrorBody | null,
        message: string,
    ) {
        super(message);
        this.name = "ApiError";
    }

    get requestId() { return this.body?.requestId; }
    get isUnauthorized() { return this.status === 401; }
    get isForbidden() { return this.status === 403; }
    get isNetworkError() { return this.status === 0; }
    get fieldErrors() { return this.body?.errors ?? []; }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

const tokens = new Map<number, string>();
const expiredHandlers: ((player: PlayerMp) => void)[] = [];

function buildUrl(path: string, query?: RequestOptions["query"]) {
    const url = new URL(BASE_URL + (path.startsWith("/") ? path : `/${path}`));
    for (const [key, value] of Object.entries(query ?? {})) {
        if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
    return url;
}

async function request<TRes, TBody = undefined>(
    method: Method,
    path: string,
    body: TBody | undefined,
    opts: RequestOptions = {},
): Promise<TRes> {
    const headers: Record<string, string> = {
        "x-server-key": SERVER_KEY,
        accept: "application/json",
    };

    let usedStoredToken = false;
    let accessToken = opts.token;
    if (opts.player) {
        accessToken = tokens.get(opts.player.id);
        usedStoredToken = true;
        if (!accessToken) {
            throw new ApiError(401, null, `Player ${opts.player.id} has no access token`);
        }
    }
    if (accessToken) headers.authorization = `Bearer ${accessToken}`;

    if (body !== undefined) headers["content-type"] = "application/json";

    let res: Response;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
        res = await Promise.race([
            fetch(buildUrl(path, opts.query), {
                method,
                headers,
                body: body === undefined ? undefined : JSON.stringify(body),
            }),
            new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
            }),
        ]);
    } catch (err) {
        const timedOut = (err as Error).message === "timeout";
        const e = err as any;
        console.error(`[api] ${method} ${path}`, e?.code ?? e?.cause?.code, e?.message, e?.cause);
        throw new ApiError(
            0,
            null,
            timedOut ? `${method} ${path} timed out` : `${method} ${path} failed: ${(err as Error).message}`,
        );
    } finally {
        if (timer) clearTimeout(timer);
    }

    if (res.status === 204) return undefined as TRes;

    const text = await res.text();
    let json: any = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }

    if (!res.ok) {
        const errBody = json as ApiErrorBody | null;

        if (res.status === 401 && usedStoredToken && opts.player) {
            tokens.delete(opts.player.id);
            for (const handler of expiredHandlers) handler(opts.player);
        }

        throw new ApiError(res.status, errBody, errBody?.message ?? `${method} ${path} -> ${res.status}`);
    }

    return json?.data as TRes;
}

export const api = {
    get: <TRes>(path: string, opts?: RequestOptions) =>
        request<TRes>("GET", path, undefined, opts),

    post: <TRes = void, TBody = undefined>(path: string, body?: TBody, opts?: RequestOptions) =>
        request<TRes, TBody>("POST", path, body, opts),

    put: <TRes = void, TBody = undefined>(path: string, body?: TBody, opts?: RequestOptions) =>
        request<TRes, TBody>("PUT", path, body, opts),

    patch: <TRes = void, TBody = undefined>(path: string, body?: TBody, opts?: RequestOptions) =>
        request<TRes, TBody>("PATCH", path, body, opts),

    delete: <TRes = void>(path: string, opts?: RequestOptions) =>
        request<TRes>("DELETE", path, undefined, opts),

    setToken: (player: PlayerMp, accessToken: string) => void tokens.set(player.id, accessToken),
    getToken: (player: PlayerMp) => tokens.get(player.id),
    hasToken: (player: PlayerMp) => tokens.has(player.id),
    clearToken: (player: PlayerMp) => void tokens.delete(player.id),
    onSessionExpired: (handler: (player: PlayerMp) => void) => void expiredHandlers.push(handler),
};

export async function attempt<T>(
    promise: Promise<T>,
): Promise<{ ok: true; data: T } | { ok: false; error: ApiError }> {
    try {
        return { ok: true, data: await promise };
    } catch (error) {
        if (isApiError(error)) return { ok: false, error };
        throw error; // a real bug, don't swallow it
    }
}