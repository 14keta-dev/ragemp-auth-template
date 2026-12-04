import { env } from "@/utils";
import { CanActivate, ExecutionContext, Injectable, SetMetadata, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { createHash, timingSafeEqual } from "node:crypto";

export const SKIP_SERVER_KEY = "skipServerKey";
export const SkipServerKey = () => SetMetadata(SKIP_SERVER_KEY, true);
const digest = (value: string) => createHash("sha256").update(value).digest();

@Injectable()
export class ServerKeyGuard implements CanActivate {
    private readonly expected: Buffer;

    constructor(private readonly reflector: Reflector) {
        const key = env.SERVER_KEY;
        if (!key || key.length < 32) {
            throw new Error("SERVER_KEY must be set and at least 32 characters long");
        }
        this.expected = digest(key);
    }

    canActivate(context: ExecutionContext): boolean {
        const skip = this.reflector.getAllAndOverride<boolean>(SKIP_SERVER_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (skip) return true;

        const given = context.switchToHttp().getRequest<Request>().headers["x-server-key"];

        if (typeof given !== "string" || !timingSafeEqual(digest(given), this.expected)) {
            throw new UnauthorizedException();
        }
        return true;
    }
}