import { configureStore } from "@reduxjs/toolkit";
import notifications from "./notificationsSlice";

export const setupStore = () =>
    configureStore({
        reducer: {
            app: (state: Record<string, never> = {}) => state,
            notifications,
        },
    });

export type AppStore = ReturnType<typeof setupStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];