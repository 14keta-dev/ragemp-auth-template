import { AuthApiEventNames, AuthApiSignInData, AuthApiSignUpData } from "@/shared";
import rpc from "rage-rpc";

function forward<T = void>(event: string, serialize: (data: T) => string[] = () => []) {
    rpc.register(event, (data: T) => mp.events.callRemote(event, ...serialize(data)));
}

const asJson = (d: unknown) => [JSON.stringify(d ?? {})];

export function registerAuthCefBridge() {
    forward(AuthApiEventNames.ResendCode);
    forward<AuthApiSignInData>(AuthApiEventNames.SignIn, asJson);
    forward<AuthApiSignUpData>(AuthApiEventNames.SignUp, asJson);

    forward<{ code?: string } | string | undefined>(
        AuthApiEventNames.VerifyEmail,
        (d) => [typeof d === "string" ? d : String(d?.code ?? "")],
    );

    forward<string>(AuthApiEventNames.Resume, (token) => [String(token ?? "")]);
}