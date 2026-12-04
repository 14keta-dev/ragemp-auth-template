import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
    SetMetadata,
    UnauthorizedException,
    createParamDecorator,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { AccessTokenService } from "@/service/access-token.service";
import { SKIP_SERVER_KEY } from "./server-key.guard.js";

export const IS_PUBLIC = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC, true);

export type AuthContext = { accountId: string; username: string; accessToken: string };
type AuthedRequest = Request & { auth?: AuthContext };

export const Auth = createParamDecorator(
    (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AuthedRequest>().auth,
);

@Injectable()
export class AccessTokenGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly tokens: AccessTokenService,
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const targets = [context.getHandler(), context.getClass()];
        if (
            this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets) ||
            this.reflector.getAllAndOverride<boolean>(SKIP_SERVER_KEY, targets)
        ) {
            return true;
        }

        const req = context.switchToHttp().getRequest<AuthedRequest>();
        const [scheme, token] = (req.headers.authorization ?? "").split(" ");
        if (scheme !== "Bearer" || !/^[a-f0-9]{64}$/.test(token ?? "")) {
            throw new UnauthorizedException("Missing or invalid access token");
        }

        const found = await this.tokens.lookup(token);
        if (!found || found.token.expiresAt.getTime() <= Date.now()) {
            if (found) await this.tokens.deleteById(found.token.id);
            throw new UnauthorizedException("Missing or invalid access token");
        }

        const { account } = found;

        if (account.suspended && !account.suspendedUntil) {
            throw new ForbiddenException({ message: "Account is suspended", duration: null });
        }
        if (account.suspendedUntil && account.suspendedUntil.getTime() > Date.now()) {
            throw new ForbiddenException({
                message: "Account is temporarily suspended",
                suspendedUntil: account.suspendedUntil,
                duration: account.suspendedUntil.getTime() - Date.now(),
            });
        }
        if (!account.emailVerified) {
            throw new ForbiddenException("Email not verified");
        }

        await this.tokens.slide(found.token);

        req.auth = { accountId: account.id, username: account.username, accessToken: token };
        return true;
    }
}