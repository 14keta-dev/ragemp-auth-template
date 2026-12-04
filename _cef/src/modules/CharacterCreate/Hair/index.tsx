import { Check } from "lucide-react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { CharacterDataKeys, CharacterDataType, CharacterOptions } from "@shared";
import { OPTION_COUNT, useApplyValues, useCategorySync, type CharacterFormData } from "../shared/form";
import { buildHair, randomHair } from "../shared/payloade";
import { OptionGrid, PageShell, Section, labelClass } from "../shared/ui";

type HairField = "hairStyle" | "hairColor" | "browsStyle" | "browsColor" | "facialHair" | "facialColor";

const SECTIONS: { title: string; style: HairField; color: HairField }[] = [
    { title: "Hair", style: "hairStyle", color: "hairColor" },
    { title: "Brows", style: "browsStyle", color: "browsColor" },
    { title: "Facial hair", style: "facialHair", color: "facialColor" },
];

const SWATCHES = [
    { name: "Charcoal", hex: "#1C1F21" },
    { name: "Brown", hex: "#5C3B24" },
    { name: "Blonde", hex: "#D6B97B" },
    { name: "Black", hex: "#020202" },
    { name: "Grey", hex: "#706C66" },
];

const chipClass = "border-2 border-primary px-1.5 py-0.5 font-mono text-[0.65rem] font-black uppercase";

const checkColor = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? "#020202" : "#ffffff";
};

type ColorSwatchesProps = {
    label: string;
    count: number;
    value: number;
    onChange: (i: number) => void;
};

const ColorSwatches = ({ label, count, value, onChange }: ColorSwatchesProps) => (
    <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
            <span className={labelClass}>{label}</span>
            <span className={chipClass}>{SWATCHES[value]?.name ?? `#${value + 1}`}</span>
        </div>
        <div
            role="radiogroup"
            aria-label={label}
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${Math.min(count, 5)}, minmax(0, 1fr))` }}
        >
            {Array.from({ length: count }, (_, i) => {
                const swatch = SWATCHES[i];
                const isActive = i === value;
                return (
                    <button
                        key={i}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        aria-label={swatch?.name ?? `${label} ${i + 1}`}
                        title={swatch?.name}
                        onClick={() => onChange(i)}
                        style={{ backgroundColor: swatch?.hex }}
                        className={`relative flex h-12 items-center justify-center rounded-none border-2 border-primary bg-muted transition-[transform,box-shadow] motion-reduce:transition-none ${isActive
                            ? "-translate-x-0.5 -translate-y-0.5 shadow-[4px_4px_0_0_var(--color-primary)]"
                            : "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--color-primary)]"
                            }`}
                    >
                        {isActive && swatch && (
                            <Check className="size-5" strokeWidth={4} style={{ color: checkColor(swatch.hex) }} />
                        )}
                    </button>
                );
            })}
        </div>
    </div>
);

export const HairPage = () => {
    const { control } = useFormContext<CharacterFormData>();
    const gender = useWatch({ control, name: "gender" });
    const apply = useApplyValues();
    useCategorySync(CharacterDataType.Hair, buildHair);

    const facialStyles = CharacterOptions[CharacterDataKeys.facialHair][gender].length;
    const styleCount = (f: HairField) => (f === "facialHair" ? facialStyles : OPTION_COUNT[f]);

    return (
        <PageShell title="Hair" onRandomize={() => apply(randomHair(gender))}>
            {SECTIONS.filter((s) => s.style !== "facialHair" || facialStyles > 1).map((s) => (
                <Section key={s.title} title={s.title}>
                    <Controller
                        name={s.style}
                        control={control}
                        render={({ field }) => (
                            <OptionGrid
                                label="Style"
                                count={styleCount(s.style)}
                                value={Math.min(field.value, styleCount(s.style) - 1)}
                                onChange={field.onChange}
                            />
                        )}
                    />
                    <Controller
                        name={s.color}
                        control={control}
                        render={({ field }) => (
                            <ColorSwatches
                                label="Color"
                                count={OPTION_COUNT[s.color]}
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