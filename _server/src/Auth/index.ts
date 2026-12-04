import {
    AuthApiEventNames,
    AuthApiSignInData,
    AuthApiSignUpData,
    AuthServerEvents,
    BaseEventHandler,
} from "@/shared";
import { api } from "@/utils";
import { CharacterEditorServiceHandler } from "../CharacterCreation/CharacterEditorServiceHandler";
import { OnlineAccounts } from "./onlineAccounts";
import { asString, parseJson } from "./payload";
import type { AuthSession } from "./session";
import { AuthSessionHandler } from "./sessionHandler";

const Priority = {
    Default: 1,
    Cleanup: 0,
} as const;

function onAuthEvent<A extends unknown[]>(
    event: string,
    run: (session: AuthSession, ...args: A) => unknown,
) {
    BaseEventHandler.get(event).addHandler((player: PlayerMp, ...args: A) => {
        const session = AuthSessionHandler.get(player);
        if (session) return run(session, ...args);
    }, Priority.Default);
}

BaseEventHandler.get("playerJoin").addHandler((player: PlayerMp) => {
    AuthSessionHandler.create(player);
}, Priority.Cleanup);

BaseEventHandler.get(AuthServerEvents.StartSession).addHandler((player: PlayerMp) => {
    if (player.accountId) return;
    AuthSessionHandler.create(player).show();
}, Priority.Default);

onAuthEvent(AuthApiEventNames.SignIn, (session, json: unknown) => {
    const data = parseJson<AuthApiSignInData>(json);
    if (!data) return session.reportTampering();

    return session.onPlayerTryLogin(
        asString(data.username),
        asString(data.password),
        data.remember === true,
    );
});

onAuthEvent(AuthApiEventNames.SignUp, (session, json: unknown) => {
    const data = parseJson<AuthApiSignUpData>(json);
    if (!data) return session.reportTampering();

    return session.onPlayerTryRegister(
        asString(data.username),
        asString(data.password),
        asString(data.repass),
        asString(data.email),
    );
});

onAuthEvent(AuthApiEventNames.VerifyEmail, (session, code: unknown) =>
    session.onPlayerTryVerify(asString(code).trim()));

onAuthEvent(AuthApiEventNames.Resume, (session, token: unknown) =>
    session.onPlayerTryResume(asString(token)));

onAuthEvent(AuthApiEventNames.ResendCode, (session) => session.onPlayerTryResend());

BaseEventHandler.get("playerQuit").addHandler((player: PlayerMp) => {
    AuthSessionHandler.dispose(player);
    OnlineAccounts.release(player);
    CharacterEditorServiceHandler.remove(player);
    api.clearToken(player);
}, Priority.Cleanup);