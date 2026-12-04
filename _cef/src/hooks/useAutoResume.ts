import { useEffect } from "react";
import rpc from "rage-rpc";
import { loadToken } from "../lib/sessionToken";
import { AuthApiEventNames } from "@shared";

let tried = false;

export function useAutoResume() {
    useEffect(() => {
        if (tried) return;
        tried = true;

        const token = loadToken();
        if (token) rpc.callClient(AuthApiEventNames.Resume, token);
    }, []);
}
