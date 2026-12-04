import React from "react";
import { Controller, useController, useFormContext } from "react-hook-form";
import { CharacterDataType } from "@shared";
import { FACE_CONTROLS, useApplyValues, useCategorySync, type CharacterFormData, type FaceData } from "../shared/form";
import { buildFace, randomFace } from "../shared/payloade";
import { FeatureSlider, PageShell, Section, XYPad } from "../shared/ui";
import { FACE_CONTROLS_CATEGORYS, type FaceControlItem, type FaceControlsGroup } from "./types";

const meta = (name: keyof FaceData) => FACE_CONTROLS.find((c) => c.name === name)!;

const SliderField = ({ name }: { name: keyof FaceData }) => {
    const { control } = useFormContext<CharacterFormData>();
    const c = meta(name);
    return (
        <Controller
            name={name}
            control={control}
            render={({ field }) => (
                <FeatureSlider
                    label={c.label}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    leftLabel={c.left}
                    rightLabel={c.right}
                    defaultValue={0}
                />
            )}
        />
    );
};

const XYField = ({ label, x, y }: { label: string; x: keyof FaceData; y: keyof FaceData }) => {
    const { control } = useFormContext<CharacterFormData>();
    const fx = useController({ name: x, control }).field;
    const fy = useController({ name: y, control }).field;
    const mx = meta(x);
    const my = meta(y);
    return (
        <XYPad
            label={label}
            x={fx.value}
            y={fy.value}
            onChange={(next) => {
                fx.onChange(next.x);
                fy.onChange(next.y);
            }}
            xLabels={[mx.left, mx.right]}
            yLabels={[my.left, my.right]}
        />
    );
};

const renderItem = (item: FaceControlItem) =>
    item.kind === "xy" ? (
        <XYField key={`${item.x}-${item.y}`} label={item.label} x={item.x} y={item.y} />
    ) : (
        <SliderField key={item.name} name={item.name} />
    );

export const FacePage = () => {
    const apply = useApplyValues();
    useCategorySync(CharacterDataType.Face, buildFace);
    const [selected, setSelected] = React.useState<FaceControlsGroup>(FACE_CONTROLS_CATEGORYS[0]);

    return (
        <PageShell title="Face" onRandomize={() => apply(randomFace())}>
            <div
                role="tablist"
                aria-label="Face category"
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${FACE_CONTROLS_CATEGORYS.length}, minmax(0, 1fr))` }}
            >
                {FACE_CONTROLS_CATEGORYS.map((c) => {
                    const isActive = c.label === selected.label;
                    const Icon = c.icon;
                    return (
                        <button
                            key={c.label}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            title={c.label}
                            onClick={() => setSelected(c)}
                            className={`flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-none border-2 border-primary font-mono text-[0.6rem] font-black uppercase tracking-wide transition-[transform,box-shadow,background-color,color] motion-reduce:transition-none ${isActive
                                    ? "bg-primary text-primary-foreground shadow-[3px_3px_0_0_var(--color-muted-foreground)]"
                                    : "bg-background text-primary hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--color-primary)]"
                                }`}
                        >
                            <Icon className="size-5" strokeWidth={isActive ? 3 : 2} />
                            <span className="max-w-full truncate">{c.label}</span>
                        </button>
                    );
                })}
            </div>

           
            {selected.sections.map((section) => (
                <Section key={section.title} title={section.title}>
                    {section.items.map(renderItem)}
                </Section>
            ))}
        </PageShell>
    );
};