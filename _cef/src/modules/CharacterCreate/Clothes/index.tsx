import { ChevronLeft, ChevronRight, Footprints, PersonStanding, Shirt, type LucideIcon } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import { CharacterDataType } from "@shared";
import { Button } from "@/components/ui/button";
import { OPTION_COUNT, useApplyValues, useCategorySync, type CharacterFormData } from "../shared/form";
import { buildClothes, randomClothes } from "../shared/payloade";
import { PageShell, Section } from "../shared/ui";

const FIELDS = [
    { name: "top", title: "Top", icon: Shirt },
    { name: "legs", title: "Legs", icon: PersonStanding },
    { name: "shoes", title: "Shoes", icon: Footprints },
] as const;

const arrowBtnClass =
    "h-full w-12 shrink-0 rounded-none border-2 border-primary bg-background p-0 text-primary " +
    "shadow-[3px_3px_0_0_var(--color-muted-foreground)] " +
    "transition-[transform,box-shadow,background-color,color] motion-reduce:transition-none " +
    "hover:bg-primary hover:text-primary-foreground " +
    "active:translate-x-0.5 active:translate-y-0.5 active:shadow-none";

type ClothesPickerProps = {
    label: string;
    icon: LucideIcon;
    count: number;
    value: number;
    onChange: (i: number) => void;
};

const ClothesPicker = ({ label, icon: Icon, count, value, onChange }: ClothesPickerProps) => {
    const prev = () => onChange((value - 1 + count) % count);
    const next = () => onChange((value + 1) % count);

    return (
        <div className="flex h-24 items-stretch gap-2">
            <Button type="button" aria-label={`Previous ${label}`} onClick={prev} className={arrowBtnClass}>
                <ChevronLeft className="size-5" strokeWidth={3} />
            </Button>

            <div
                aria-live="polite"
                className="relative flex flex-1 items-center justify-center gap-4 border-2 border-primary bg-background"
            >
                <Icon className="size-9 text-primary" strokeWidth={2.5} />
                <div className="flex flex-col leading-none">
                    <span className="font-mono text-4xl font-black tracking-tighter">
                        {String(value + 1).padStart(2, "0")}
                    </span>
                    <span className="mt-1 font-mono text-[0.65rem] font-black uppercase tracking-wide text-muted-foreground">
                        of {count}
                    </span>
                </div>
                <span className="absolute left-0 top-0 border-b-2 border-r-2 border-primary bg-primary px-1.5 py-0.5 font-mono text-[0.6rem] font-black uppercase tracking-wide text-primary-foreground">
                    {label}
                </span>
            </div>

            <Button type="button" aria-label={`Next ${label}`} onClick={next} className={arrowBtnClass}>
                <ChevronRight className="size-5" strokeWidth={3} />
            </Button>
        </div>
    );
};

export const ClothesPage = () => {
    const { control } = useFormContext<CharacterFormData>();
    const apply = useApplyValues();
    useCategorySync(CharacterDataType.Clothes, buildClothes);

    return (
        <PageShell title="Clothes" onRandomize={() => apply(randomClothes())}>
            {FIELDS.map(({ name, title, icon }) => (
                <Section key={name} title={title}>
                    <Controller
                        name={name}
                        control={control}
                        render={({ field }) => (
                            <ClothesPicker
                                label={title}
                                icon={icon}
                                count={OPTION_COUNT[name]}
                                value={field.value}
                                onChange={field.onChange}
                            />
                        )}
                    />
                </Section>
            ))}
        </PageShell>
    );
};