import React from "react";
import { useLocation } from "react-router";
import type { AuthRouteState, AuthScreen } from "@shared";
import { LogInCard } from "./Login";
import { useAutoResume } from "@/hooks/useAutoResume";
import { SignUpCard } from "./Signup";
export { AuthVerify } from "./AuthVerify";
 
export const AuthModule = () => {
    useAutoResume(); 
    const routeState = useLocation().state as AuthRouteState;
    const [screen, setScreen] = React.useState<AuthScreen>(routeState?.screen ?? "login");

    return (
        <div
            className="flex items-center justify-center h-screen"
            style={{ backgroundColor: "rgba(0, 0, 0, 0.15)" }}
        >
            {screen === "login" && (
                <LogInCard
                    onChange={setScreen}
                    notice={routeState?.verified ? "Email verified. You can log in now." : undefined}
                />
            )}
            {screen === "signUp" && <SignUpCard onChange={setScreen} />}
        </div>
    );
};