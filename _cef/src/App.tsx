import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router";
import rpc from "rage-rpc";
import type { UnknownAction } from "@reduxjs/toolkit";
import { AuthClientEvents } from "@shared";

import { useAppDispatch } from "@/hooks/redux";
import { clearToken, saveToken } from "./lib/sessionToken";
import { NotificationHost } from "./modules/notification/host";

type NavigateRequest = { to: string; state?: unknown };

export const Master = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    rpc.register("cef:navigateTo", ({ to, state }: NavigateRequest) => {
      navigate(to, { state, replace: true });
      return true;
    });

    return () => {
      rpc.unregister("cef:navigateTo");
    };
  }, [navigate]);

  useEffect(() => {
    rpc.register("executeRpc", (action: UnknownAction) => {
      dispatch(action);
    });
    rpc.register(AuthClientEvents.SaveSession, ({ token }: { token: string }) => saveToken(token));
    rpc.register(AuthClientEvents.ClearSession, () => clearToken());

    rpc.callClient("cef:log", "master mounted, sending cef:ready").catch(() => { });
    rpc.callClient("cef:ready").catch((e) =>
      rpc.callClient("cef:log", `cef:ready failed: ${String(e)}`).catch(() => { }),
    );

    return () => {
      rpc.unregister("executeRpc");
      rpc.unregister(AuthClientEvents.SaveSession);
      rpc.unregister(AuthClientEvents.ClearSession);
    };
  }, [dispatch]);

  return (
    <>
      <Outlet />
      <NotificationHost />
    </>
  );
};