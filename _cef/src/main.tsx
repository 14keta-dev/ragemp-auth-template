import "@/lib/mp"
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { NotifyApi, NotificationTypes, NotificationPositions, type NotificationsActionSend } from "@shared";
import { Routing } from "./routes";
import rpc from "rage-rpc";
import "./index.css";
import { setupStore } from "./lib/store";

const store = setupStore();

if (import.meta.env.DEV) {
  (window as any).notify = (opts: Partial<NotificationsActionSend> = {}) =>
    store.dispatch(
      NotifyApi.show({
        type: NotificationTypes.Info,
        text: "Test notification",
        duration: 4,
        position: NotificationPositions.TopRight,
        label: opts.type ?? NotificationTypes.Info,
        ...opts,
      }),
    );
}

const forward = (msg: string) => rpc.callClient("cef:log", msg).catch(() => { });
window.addEventListener("error", (e) => forward(`error: ${e.message} @ ${e.filename}:${e.lineno}`));
window.addEventListener("unhandledrejection", (e) => forward(`rejection: ${String(e.reason)}`));
forward(`userAgent: ${navigator.userAgent}`);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <Routing />
    </Provider>
  </StrictMode>,
);