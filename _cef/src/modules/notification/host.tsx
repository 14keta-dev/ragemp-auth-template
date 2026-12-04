import { NotificationPositions } from "@shared";
import { useAppSelector } from "@/hooks/redux";
import { cn } from "@/lib/utils";
import Notification from "./index";

const containerClasses: Record<NotificationPositions, string> = {
    [NotificationPositions.TopRight]: "top-8 right-8 items-end",
    [NotificationPositions.Bottom]: "bottom-8 left-1/2 -translate-x-1/2 items-center",
};

const positions = Object.keys(containerClasses).map(Number) as NotificationPositions[];

export const NotificationHost = () => {
    const items = useAppSelector((s) => s.notifications.items);

    return (
        <>
            {positions.map((pos) => {
                const group = items.filter((n) => n.position === pos);
                if (group.length === 0) return null;
                return (
                    <div
                        key={pos}
                        className={cn(
                            "pointer-events-none fixed z-50 flex flex-col gap-3",
                            containerClasses[pos],
                        )}
                    >
                        {group.map((n) => (
                            <Notification key={n.id} {...n} />
                        ))}
                    </div>
                );
            })}
        </>
    );
};