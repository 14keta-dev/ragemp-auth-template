export enum NotificationTypes {
	Info = "Info",
	Error = "Error",
	Warning = "Warning",
	Success = "Success", 
}

export enum NotificationPositions {
	TopRight,
	Bottom,
}

export interface NotificationsActionSend {
	position: NotificationPositions
	type: NotificationTypes
	label: string,
	text: string
	duration: number
}


