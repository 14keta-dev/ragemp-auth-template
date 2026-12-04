import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { NotificationsActionSend } from "@shared";

export const MAX_VISIBLE = 5;

export interface NotificationItem extends NotificationsActionSend {
    id: number;
    closing?: boolean;
}

const notificationsSlice = createSlice({
    name: "notifications",
    initialState: { items: [] as NotificationItem[], nextId: 1 },
    reducers: {
        send(state, action: PayloadAction<NotificationsActionSend>) {
            const item: NotificationItem = { ...action.payload, id: state.nextId++ };
            state.items.push(item);

            const active = state.items.filter(
                (n) => n.position === item.position && !n.closing,
            );
            const overflow = active.length - MAX_VISIBLE;
            for (let i = 0; i < overflow; i++) active[i].closing = true;
        },
        dismiss(state, action: PayloadAction<number>) {
            const n = state.items.find((n) => n.id === action.payload);
            if (n) n.closing = true;
        },
        remove(state, action: PayloadAction<number>) {
            state.items = state.items.filter((n) => n.id !== action.payload);
        },
    },
});

export const { send, dismiss, remove } = notificationsSlice.actions;
export default notificationsSlice.reducer;