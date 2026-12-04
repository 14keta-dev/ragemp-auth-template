import { NotificationPositions, NotificationTypes } from "@shared";
import { Info, SquareCheck, SquareX, TriangleAlert } from "lucide-react";
import { useEffect, type FC, type ReactNode } from "react";
import { useAppDispatch } from "@/hooks/redux";
import { dismiss, remove, type NotificationItem } from "@/lib/notificationsSlice";
import { cn } from "@/lib/utils";

const EXIT_MS = 200;

const enterClasses: Record<NotificationPositions, string> = {
    [NotificationPositions.TopRight]: "notify-enter-right",
    [NotificationPositions.Bottom]: "notify-enter-bottom",
};

const typeStyles: Record<
    NotificationTypes,
    { icon: ReactNode; cell: string; frame: string; shadow: string; bar: string }
> = {
    [NotificationTypes.Info]: {
        icon: <Info className="size-6" strokeWidth={2.5} />,
        cell: "bg-primary text-primary-foreground",
        frame: "border-primary",
        shadow: "shadow-[6px_6px_0_0_var(--color-primary)]",
        bar: "bg-primary",
    },
    [NotificationTypes.Success]: {
        icon: <SquareCheck className="size-6" strokeWidth={2.5} />,
        cell: "bg-primary text-primary-foreground",
        frame: "border-primary",
        shadow: "shadow-[6px_6px_0_0_var(--color-primary)]",
        bar: "bg-primary",
    },
    [NotificationTypes.Warning]: {
        icon: <TriangleAlert className="size-6" strokeWidth={2.5} />,
        cell: "bg-background text-primary",
        frame: "border-primary",
        shadow: "shadow-[6px_6px_0_0_var(--color-primary)]",
        bar: "bg-primary",
    },
    [NotificationTypes.Error]: {
        icon: <SquareX className="size-6" strokeWidth={2.5} />,
        cell: "bg-destructive text-destructive-foreground",
        frame: "border-destructive",
        shadow: "shadow-[6px_6px_0_0_var(--color-destructive)]",
        bar: "bg-destructive",
    },
};

const Notification: FC<NotificationItem> = ({ id, type, label, text, duration, position, closing }) => {
    const dispatch = useAppDispatch();
    const style = typeStyles[type];

    useEffect(() => {
        if (closing) return;
        const timer = setTimeout(() => dispatch(dismiss(id)), duration * 1000);
        return () => clearTimeout(timer);
    }, [id, duration, closing, dispatch]);

    useEffect(() => {
        if (!closing) return;
        const timer = setTimeout(() => dispatch(remove(id)), EXIT_MS);
        return () => clearTimeout(timer);
    }, [id, closing, dispatch]);

    return (
        <div
            role="status"
            className={cn(
                "pointer-events-auto relative flex w-[22rem] max-w-[90vw] items-stretch overflow-hidden",
                "border-2 bg-card text-card-foreground",
                style.frame,
                style.shadow,
                closing ? "notify-exit" : enterClasses[position],
            )}
        >
            <div
                className={cn(
                    "flex w-14 shrink-0 items-center justify-center border-r-2",
                    style.frame,
                    style.cell,
                )}
            >
                {style.icon}
            </div>

            <div className="min-w-0 flex-1 px-4 pt-3 pb-4">
                <p className="font-mono text-sm leading-tight font-bold">{label}</p>
                <p className="mt-1 font-mono text-xs leading-relaxed break-words text-foreground/75">{text}</p>
            </div>

            <div
                className={cn("absolute bottom-0 left-0 h-1.5 w-full origin-left", style.bar)}
                style={{
                    animation: `notify-progress ${duration}s steps(${Math.max(1, Math.round(duration * 4))}, end) forwards`,
                    animationPlayState: closing ? "paused" : "running",
                }}
            />
        </div>
    );
};

export default Notification;