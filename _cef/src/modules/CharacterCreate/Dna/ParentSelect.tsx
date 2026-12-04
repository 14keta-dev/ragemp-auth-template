import { useState, type FC } from "react";
import { PARENT_IDS } from "@shared";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { GensData } from "./data";

export const FATHER_IDS = PARENT_IDS.father;
export const MOTHER_IDS = PARENT_IDS.mother;

export type ParentType = "father" | "mother";

type Props = {
    parent: ParentType;
    selected: number;
    onSelect: (id: number) => void;
};

export const ParentSelectDialog: FC<Props> = ({ parent, selected, onSelect }) => {
    const [open, setOpen] = useState(false);

    const ids = PARENT_IDS[parent];
    const current = GensData[selected];
    const title = parent === "father" ? "Select father" : "Select mother";

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className="flex min-h-40 w-full flex-1 flex-col overflow-hidden rounded-none border-2 border-primary bg-background text-left font-mono transition-shadow hover:shadow-[4px_4px_0_0_var(--color-primary)] motion-reduce:transition-none"
                >
                    <img
                        src={current?.imageUrl}
                        alt={current?.name}
                        className="min-h-0 w-full flex-1 object-cover"
                    />
                    <span className="truncate border-t-2 border-primary px-3 py-2.5 text-sm font-black uppercase tracking-wide">
                        {current?.name}
                    </span>
                </button>
            </DialogTrigger>

            <DialogContent className="max-w-2xl rounded-none border-2 border-primary shadow-[10px_10px_0_0_var(--color-primary)]">
                <DialogHeader>
                    <DialogTitle className="font-black uppercase tracking-tighter">
                        {title}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        Pick a {parent} for your character
                    </DialogDescription>
                </DialogHeader>

                <div className="grid max-h-[60vh] grid-cols-3 gap-3 overflow-y-auto p-1 sm:grid-cols-4">
                    {ids.map((id) => {
                        const gen = GensData[id];
                        if (!gen) return null; 
                        const { name, imageUrl } = gen;
                        const isActive = id === selected;

                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => {
                                    onSelect(id);
                                    setOpen(false);
                                }}
                                className={`group relative aspect-square overflow-hidden rounded-none border-2 border-primary transition-transform motion-reduce:transition-none ${isActive
                                    ? "shadow-[4px_4px_0_0_var(--color-muted-foreground)]"
                                    : "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-primary)]"
                                    }`}
                            >
                                <img
                                    src={imageUrl}
                                    alt={name}
                                    loading="lazy"
                                    className="size-full object-cover"
                                />
                                <span
                                    className={`absolute inset-x-0 bottom-0 border-t-2 border-primary py-1 text-center font-mono text-[0.65rem] font-black uppercase ${isActive
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-background text-primary group-hover:bg-primary group-hover:text-primary-foreground"
                                        }`}
                                >
                                    {name}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </DialogContent>
        </Dialog>
    );
};