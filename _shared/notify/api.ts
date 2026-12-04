import { NotificationsActionSend } from "./types";

export const NotifyApi = {
	show: (payload: NotificationsActionSend) => ({ type: "notifications/send", payload }),
};
