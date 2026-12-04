import { useEffect, useState, type FC } from "react";
import { useLocation } from "react-router";
import rpc from "rage-rpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Loader2, Plus, X } from "lucide-react";

type Character = {
    characterId: number;
    slot: number;
    name: string;
    surname: string;
    level: number;
    cash: number;
    bank: number;
};

type SelectState = { characters?: Character[] } | null;

const MAX_SLOTS = 3;

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

const Stat: FC<{ label: string; value: string }> = ({ label, value }) => (
    <div className="flex items-baseline justify-between gap-3 border-b-2 border-dashed border-primary/30 py-2 last:border-b-0">
        <span className="font-mono text-[11px] font-bold uppercase text-muted-foreground">{label}</span>
        <span className="font-mono text-sm font-bold tabular-nums text-foreground">{value}</span>
    </div>
);

const EmptySlot: FC<{ index: number; disabled: boolean; dimmed: boolean; onCreate: () => void }> = ({
    index,
    disabled,
    dimmed,
    onCreate,
}) => (
    <button
        type="button"
        disabled={disabled}
        onClick={onCreate}
        className={
            "group flex w-64 flex-col items-stretch border-2 border-dashed border-muted-foreground bg-transparent " +
            "text-muted-foreground outline-none transition-[transform,box-shadow,background-color,color,border-color,opacity] " +
            "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-solid hover:border-primary hover:bg-card hover:text-primary " +
            "hover:shadow-[6px_6px_0_0_var(--color-primary)] " +
            "focus-visible:-translate-x-0.5 focus-visible:-translate-y-0.5 focus-visible:border-solid focus-visible:border-primary " +
            "focus-visible:bg-card focus-visible:text-primary focus-visible:shadow-[6px_6px_0_0_var(--color-primary)] " +
            "active:translate-x-1 active:translate-y-1 active:shadow-none " +
            "disabled:pointer-events-none motion-reduce:transition-none " +
            (dimmed ? "opacity-30" : "")
        }
    >
        <span className="w-full border-b-2 border-dashed border-current px-4 py-2.5 text-center font-mono text-xs font-bold">
            SLOT {index + 1}
        </span>

        <span className="flex h-42 w-full flex-col items-center justify-center gap-3 text-center">
            <Plus className="size-12 transition-transform group-focus-visible:rotate-90" strokeWidth={3} />
            <span className="font-mono text-sm font-black uppercase tracking-wide">Create character</span>
        </span>

        <span className="flex w-full items-center justify-center gap-2 border-t-2 border-dashed border-current px-5 py-3 font-mono text-sm font-black uppercase tracking-wide">
            <span>New</span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" strokeWidth={3} />
        </span>
    </button>
);

export const CharacterSelect = () => {
    const location = useLocation();
    const characters = (location.state as SelectState)?.characters ?? [];

    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [playing, setPlaying] = useState(false);

    const slots: (Character | null)[] = Array.from(
        { length: MAX_SLOTS },
        (_, i) => characters.find((c) => c.slot === i) ?? null,
    );

    useEffect(() => {
        rpc.callClient("characterSelect::select", selectedId).catch(() => { });
    }, [selectedId]);

    useEffect(() => {
        if (playing) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setSelectedId(null);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [playing]);

    function onToggle(c: Character) {
        if (playing) return;
        setSelectedId((cur) => (cur === c.characterId ? null : c.characterId));
    }

    

    async function onPlay(c: Character) {
        if (playing) return;
        setPlaying(true);
        try {
            await rpc.callClient("characterSelect::play", c.characterId);
        } catch {
            setPlaying(false);
        }
    }

    async function onCreate() {
        if (playing) return;
        setPlaying(true);
        try {
            await rpc.callClient("characterSelect::create");
        } catch {
            setPlaying(false);
        }
    }

    return (
        <div className="fixed inset-0 flex items-end justify-center gap-8 p-8 pb-12">
            {slots.map((c, i) => {
                const dimmed = selectedId !== null && c?.characterId !== selectedId;

                if (!c) {
                    return (
                        <EmptySlot
                            key={`empty-${i}`}
                            index={i}
                            disabled={playing}
                            dimmed={dimmed}
                            onCreate={onCreate}
                        />
                    );
                }

                const isSelected = selectedId === c.characterId;

                return (
                    <div
                        key={c.characterId}
                        className={
                            "group w-64 transition-[transform,opacity] motion-reduce:transition-none " +
                            "hover:-translate-x-0.5 hover:-translate-y-0.5 " +
                            (isSelected ? "-translate-x-1 -translate-y-1 " : "") +
                            (dimmed ? "opacity-50 hover:opacity-100 " : "") +
                            (playing && dimmed ? "pointer-events-none opacity-30 " : "")
                        }
                    >
                        <Card
                            className={
                                "gap-0 overflow-hidden rounded-none border-2 border-primary bg-card py-0 transition-shadow " +
                                "group-hover:shadow-[10px_10px_0_0_var(--color-primary)] motion-reduce:transition-none " +
                                (isSelected
                                    ? "shadow-[12px_12px_0_0_var(--color-primary)]"
                                    : "shadow-[6px_6px_0_0_var(--color-primary)]")
                            }
                        >
                            <button
                                type="button"
                                disabled={playing}
                                aria-pressed={isSelected}
                                onClick={() => onToggle(c)}
                                className="block w-full text-left outline-none focus-visible:bg-primary/5 disabled:cursor-default"
                            >
                                <div className="flex items-stretch justify-between border-b-2 border-primary bg-primary font-mono text-xs font-bold text-primary-foreground">
                                    <span className="px-4 py-2.5">ID #{c.characterId}</span>
                                    <span className="border-l-2 border-primary-foreground/30 px-4 py-2.5">
                                        LVL {c.level}
                                    </span>
                                </div>

                                <CardHeader className="gap-1 px-5 pb-0 pt-5">
                                    <CardTitle className="text-3xl font-black uppercase leading-[0.92] tracking-tighter">
                                        {c.name}
                                        <br />
                                        <span className="text-foreground/60">{c.surname}</span>
                                    </CardTitle>
                                </CardHeader>

                                <CardContent className="px-5 pb-5 pt-4">
                                    <Stat label="Cash" value={money(c.cash)} />
                                    <Stat label="Bank" value={money(c.bank)} />
                                </CardContent>
                            </button>

                            {isSelected ? (
                                <div className="flex items-stretch border-t-2 border-primary">
                                    <button
                                        type="button"
                                        disabled={playing}
                                        onClick={() => onPlay(c)}
                                        autoFocus
                                        className={
                                            "flex flex-1 items-center justify-between bg-primary px-5 py-3 " +
                                            "font-mono text-sm font-black uppercase tracking-wide text-primary-foreground outline-none " +
                                            "transition-colors hover:bg-background hover:text-primary " +
                                            "focus-visible:bg-background focus-visible:text-primary " +
                                            "disabled:opacity-60 motion-reduce:transition-none"
                                        }
                                    >
                                        {playing ? (
                                            <>
                                                <span>Loading…</span>
                                                <Loader2 className="size-4 animate-spin" strokeWidth={3} />
                                            </>
                                        ) : (
                                            <>
                                                <span>Play</span>
                                                <ArrowRight className="size-4" strokeWidth={3} />
                                            </>
                                        )}
                                    </button>

                                    <button
                                        type="button"
                                        disabled={playing}
                                        aria-label="Cancel selection"
                                        onClick={() => setSelectedId(null)}
                                        className={
                                            "flex w-12 items-center justify-center border-l-2 border-primary bg-background text-primary outline-none " +
                                            "transition-colors hover:bg-primary hover:text-primary-foreground " +
                                            "focus-visible:bg-primary focus-visible:text-primary-foreground " +
                                            "disabled:opacity-40 motion-reduce:transition-none"
                                        }
                                    >
                                        <X className="size-4" strokeWidth={3} />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    disabled={playing}
                                    onClick={() => onToggle(c)}
                                    className={
                                        "flex w-full items-center justify-between border-t-2 border-primary px-5 py-3 " +
                                        "font-mono text-sm font-black uppercase tracking-wide outline-none transition-colors " +
                                        "group-hover:bg-primary group-hover:text-primary-foreground " +
                                        "focus-visible:bg-primary focus-visible:text-primary-foreground " +
                                        "motion-reduce:transition-none"
                                    }
                                >
                                    <span>Select</span>
                                    <ArrowRight
                                        className="size-4 transition-transform group-hover:translate-x-1"
                                        strokeWidth={3}
                                    />
                                </button>
                            )}
                        </Card>
                    </div>
                );
            })}
        </div>
    );
};