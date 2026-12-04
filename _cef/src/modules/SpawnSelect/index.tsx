import { useEffect, useState } from "react";
import rpc from "rage-rpc";
import { Dices, History, House, Loader2, Users, type LucideIcon } from "lucide-react";
import { SpawnSelectApiEventNames, type SpawnOption, type SpawnType } from "@shared";
import { Card, CardContent } from "@/components/ui/card";

const SPAWN_META: Record<SpawnType, { label: string; icon: LucideIcon }> = {
    latest: { label: "Last location", icon: History },
    random: { label: "Random", icon: Dices },
    home: { label: "Home", icon: House },
    fraction: { label: "Fraction", icon: Users },
};

const IS_BROWSER_PREVIEW = import.meta.env.DEV && window.location.hash.includes("preview");

const MOCK_OPTIONS: SpawnOption[] = [
    { type: "latest", position: { x: 1530.18, y: 3772.48, z: 34.51, heading: -149.98 } },
    { type: "random", position: { x: -1037.7, y: -2737.8, z: 20.17, heading: 330 } },
    { type: "home", position: { x: -174.35, y: 497.31, z: 137.65, heading: 190 } },
    { type: "fraction", position: { x: 441.2, y: -981.9, z: 30.69, heading: 90 } },
];

export function SpawnSelectPage() {
    const [options, setOptions] = useState<SpawnOption[]>(IS_BROWSER_PREVIEW ? MOCK_OPTIONS : []);
    const [chosen, setChosen] = useState<SpawnType | null>(null);

    useEffect(() => {
        if (IS_BROWSER_PREVIEW) return;

        rpc.register("spawnSelect:data", (data: SpawnOption[]) => setOptions(data));
        rpc.callClient(SpawnSelectApiEventNames.Ready).catch(() => { });

        return () => rpc.unregister("spawnSelect:data");
    }, []);

    function onHover(type: SpawnType | null) {
        if (chosen) return;

        if (IS_BROWSER_PREVIEW) {
            console.log("Spawn hover:", type);
            return;
        }

        rpc.callClient(SpawnSelectApiEventNames.Hover, type).catch(() => { });
    }

    function onSpawn(type: SpawnType) {
        if (chosen) return;
        setChosen(type);

        if (IS_BROWSER_PREVIEW) {
            console.log("Spawn chosen:", type);
            setTimeout(() => setChosen(null), 1500);
            return;
        }

        rpc.callClient(SpawnSelectApiEventNames.Confirm, type).catch(() => setChosen(null));
    }

    if (options.length === 0) return null;

    return (
        <div className="fixed inset-x-0 bottom-0 flex justify-center p-8 pb-12">
            <Card
                onMouseLeave={() => onHover(null)}
                className="gap-0 rounded-none border-2 border-primary bg-card py-0 shadow-[10px_10px_0_0_var(--color-primary)]"
            >
                <div className="border-b-2 border-primary bg-primary px-7 py-2.5 font-mono text-xs font-bold text-primary-foreground">
                    Choose spawn point
                </div>

                <CardContent className="flex justify-center gap-6 px-7 py-6">
                    {options.map(({ type }) => {
                        const { label, icon: Icon } = SPAWN_META[type];
                        const isChosen = chosen === type;

                        return (
                            <button
                                key={type}
                                type="button"
                                disabled={chosen !== null}
                                onClick={() => onSpawn(type)}
                                onMouseEnter={() => onHover(type)}
                                onFocus={() => onHover(type)}
                                className={
                                    "group flex w-28 flex-col items-center gap-3 outline-none disabled:pointer-events-none " +
                                    (chosen && !isChosen ? "opacity-40" : "")
                                }
                            >
                                <span
                                    className={
                                        "flex size-20 items-center justify-center rounded-full border-2 border-primary " +
                                        "shadow-[4px_4px_0_0_var(--color-primary)] transition-[transform,box-shadow,background-color,color] " +
                                        "group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:shadow-[6px_6px_0_0_var(--color-primary)] " +
                                        "group-focus-visible:-translate-x-0.5 group-focus-visible:-translate-y-0.5 group-focus-visible:shadow-[6px_6px_0_0_var(--color-primary)] " +
                                        "group-active:translate-x-1 group-active:translate-y-1 group-active:shadow-none " +
                                        "motion-reduce:transition-none " +
                                        (isChosen
                                            ? "bg-primary text-primary-foreground"
                                            : "bg-background text-primary group-hover:bg-primary group-hover:text-primary-foreground group-focus-visible:bg-primary group-focus-visible:text-primary-foreground")
                                    }
                                >
                                    {isChosen ? (
                                        <Loader2 className="size-7 animate-spin" strokeWidth={3} />
                                    ) : (
                                        <Icon className="size-7" strokeWidth={2.5} />
                                    )}
                                </span>

                                <span className="font-mono text-xs font-black uppercase tracking-wide text-foreground">
                                    {label}
                                </span>
                            </button>
                        );
                    })}
                </CardContent>
            </Card>
        </div>
    );
}