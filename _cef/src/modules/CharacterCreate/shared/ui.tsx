import { useRef, useState, type FC, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";

export const labelClass = "font-mono text-xs font-black uppercase tracking-wide";

const chipClass = "border-2 border-primary px-1.5 py-0.5 font-mono text-[0.65rem] font-black";

const iconBtnClass =
    "h-10 w-10 shrink-0 rounded-none border-2 border-primary bg-background p-0 text-primary " +
    "shadow-[3px_3px_0_0_var(--color-muted-foreground)] " +
    "transition-[transform,box-shadow,background-color,color] motion-reduce:transition-none " +
    "hover:bg-primary hover:text-primary-foreground " +
    "active:translate-x-0.5 active:translate-y-0.5 active:shadow-none " +
    "disabled:pointer-events-none disabled:opacity-40";

export const PageShell: FC<{ title: string; onRandomize?: () => void; children: ReactNode }> = ({
    title,
    onRandomize,
    children,
}) => (
    <div>
        <div className="flex items-end justify-between gap-4">
            <h1 className="text-[2.75rem] font-black uppercase leading-[0.92] tracking-tighter">
                {title}
            </h1>
            {onRandomize && (
                <Button
                    type="button"
                    onClick={onRandomize}
                    aria-label={`Randomize ${title}`}
                    title="Randomize"
                    className={iconBtnClass}
                >
                    <Shuffle className="size-4" strokeWidth={3} />
                </Button>
            )}
        </div>
        <Separator className="mt-4 bg-primary data-[orientation=horizontal]:h-0.5" />
        <div className="flex flex-col gap-8 pt-6">{children}</div>
    </div>
);

export const Section: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
    <section className="flex flex-col gap-5">
        <h2 className={`${labelClass} border-b-2 border-primary pb-1`}>{title}</h2>
        {children}
    </section>
);

type FeatureSliderProps = {
    label: string;
    value: number;
    onChange: (v: number) => void;
    onBlur?: () => void;
    min?: number;
    max?: number;
    step?: number;
    leftLabel?: string;
    rightLabel?: string;
    defaultValue?: number;
    disabled?: boolean;
};

export const FeatureSlider: FC<FeatureSliderProps> = ({
    label,
    value,
    onChange,
    onBlur,
    min = -1,
    max = 1,
    step = 0.01,
    leftLabel,
    rightLabel,
    defaultValue,
    disabled,
}) => (
    <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
            <span className={labelClass}>{label}</span>
            <span className={chipClass}>{value > 0 && min < 0 ? "+" : ""}{value.toFixed(2)}</span>
        </div>
        <div
            className="px-1 pb-1 pt-0.5"
            title={defaultValue !== undefined ? "Double-click to reset" : undefined}
            onDoubleClick={() => defaultValue !== undefined && !disabled && onChange(defaultValue)}
        >
            <Slider
                value={[value]}
                min={min}
                max={max}
                step={step}
                disabled={disabled}
                onValueChange={([v]) => onChange(v)}
                onBlur={onBlur}
                aria-label={label}
                className={`${sliderClass} ${disabled ? "opacity-40" : ""}`}
            />
        </div>
        {(leftLabel || rightLabel) && (
            <div className="flex justify-between font-mono text-[0.65rem] font-black uppercase tracking-wide text-muted-foreground">
                <span>{leftLabel}</span>
                <span>{rightLabel}</span>
            </div>
        )}
    </div>
);

type OptionGridProps = {
    label: string;
    count: number;
    value: number;
    onChange: (i: number) => void;
};

export const OptionGrid: FC<OptionGridProps> = ({ label, count, value, onChange }) => (
    <div className="flex flex-col gap-2">
        <span className={labelClass}>{label}</span>
        <div
            role="radiogroup"
            aria-label={label}
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${Math.min(count, 5)}, minmax(0, 1fr))` }}
        >
            {Array.from({ length: count }, (_, i) => {
                const isActive = i === value;
                return (
                    <button
                        key={i}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        aria-label={`${label} ${i + 1}`}
                        onClick={() => onChange(i)}
                        className={`h-10 rounded-none border-2 border-primary font-mono text-sm font-black transition-[transform,box-shadow,background-color,color] motion-reduce:transition-none ${isActive
                            ? "bg-primary text-primary-foreground shadow-[3px_3px_0_0_var(--color-muted-foreground)]"
                            : "bg-background text-primary hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--color-primary)]"
                            }`}
                    >
                        {i + 1}
                    </button>
                );
            })}
        </div>
    </div>
);

type StepperProps = {
    label: string;
    value: number;
    min: number;
    max: number;
    onChange: (v: number) => void;
};

export const Stepper: FC<StepperProps> = ({ label, value, min, max, onChange }) => (
    <div className="flex flex-col gap-2">
        <span className={labelClass}>{label}</span>
        <div className="flex items-center gap-2">
            <Button
                type="button"
                aria-label={`Previous ${label}`}
                disabled={value <= min}
                onClick={() => onChange(value - 1)}
                className={iconBtnClass}
            >
                <ChevronLeft className="size-4" strokeWidth={3} />
            </Button>
            <div className="flex h-10 flex-1 items-center justify-center border-2 border-primary font-mono text-sm font-black uppercase">
                {value < 0 ? "None" : `${value + 1} / ${max + 1}`}
            </div>
            <Button
                type="button"
                aria-label={`Next ${label}`}
                disabled={value >= max}
                onClick={() => onChange(value + 1)}
                className={iconBtnClass}
            >
                <ChevronRight className="size-4" strokeWidth={3} />
            </Button>
        </div>
    </div>
);

type Props = {
    value: number;
    onChange: (value: number) => void;
    onBlur?: () => void;
    leftLabel?: string;
    rightLabel?: string;
    description?: string;
    display?: "split" | "none";
};


const sliderClass =
    "[&_[data-slot=slider-track]]:h-3 [&_[data-slot=slider-track]]:rounded-none " +
    "[&_[data-slot=slider-track]]:border-2 [&_[data-slot=slider-track]]:border-primary " +
    "[&_[data-slot=slider-track]]:bg-background " +
    "[&_[data-slot=slider-range]]:bg-primary " +
    "[&_[data-slot=slider-thumb]]:relative [&_[data-slot=slider-thumb]]:z-10 " +
    "[&_[data-slot=slider-thumb]]:size-5 [&_[data-slot=slider-thumb]]:rounded-none " +
    "[&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-primary " +
    "[&_[data-slot=slider-thumb]]:bg-primary " +
    "[&_[data-slot=slider-thumb]]:shadow-[3px_3px_0_0_var(--color-muted-foreground)] " +
    "[&_[data-slot=slider-thumb]]:ring-0 [&_[data-slot=slider-thumb]]:focus-visible:ring-0";

export const MixSlider: FC<Props> = ({
    value,
    onChange,
    onBlur,
    leftLabel = "Father",
    rightLabel = "Mother",
    description,
    display = "split",
}) => {
    const leftPct = Math.round((1 - value) * 100);
    const rightPct = Math.round(value * 100);

    return (
        <div className="flex flex-col gap-3">
            <div className="px-1 pb-1 pt-0.5">
                <Slider
                    value={[value]}
                    min={0}
                    max={1}
                    step={0.01}
                    onValueChange={([v]) => onChange(v)}
                    onBlur={onBlur}
                    className={sliderClass}
                />
            </div>

            <div className="flex items-center justify-between font-mono text-[0.65rem] font-black uppercase tracking-wide">
                <span className="flex items-center gap-1.5">
                    {leftLabel}
                    {display === "split" && (
                        <span className="border-2 border-primary px-1.5 py-0.5">
                            {leftPct}%
                        </span>
                    )}
                </span>
                <span className="flex items-center gap-1.5">
                    {display === "split" && (
                        <span className="border-2 border-primary px-1.5 py-0.5">
                            {rightPct}%
                        </span>
                    )}
                    {rightLabel}
                </span>
            </div>

            {description && (
                <p className="font-mono text-[0.65rem] uppercase leading-snug text-muted-foreground">
                    {description}
                </p>
            )}
        </div>
    );
};



type XYPadProps = {
    label: string;
    x: number;
    y: number;
    onChange: (next: { x: number; y: number }) => void;
    xLabels?: [string, string];
    yLabels?: [string, string];
    defaultValue?: { x: number; y: number };
    disabled?: boolean;
};

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const round2 = (v: number) => Math.round(v * 100) / 100;
const signed = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(2)}`;

const edgeLabelClass = (active: boolean) =>
    "pointer-events-none absolute border-2 border-primary px-1 py-px font-mono text-[0.6rem] font-black uppercase leading-none tracking-wide transition-colors motion-reduce:transition-none " +
    (active ? "bg-primary text-primary-foreground" : "bg-background text-primary");

const gridStyle = {
    backgroundImage:
        "linear-gradient(to right, color-mix(in oklab, var(--color-primary) 18%, transparent) 2px, transparent 2px)," +
        "linear-gradient(to bottom, color-mix(in oklab, var(--color-primary) 18%, transparent) 2px, transparent 2px)",
    backgroundSize: "25% 25%",
};

const DEAD_ZONE = 0.05;

export const XYPad: FC<XYPadProps> = ({
    label,
    x,
    y,
    onChange,
    xLabels,
    yLabels,
    defaultValue = { x: 0, y: 0 },
    disabled,
}) => {
    const padRef = useRef<HTMLDivElement>(null);
    const [dragging, setDragging] = useState(false);

    const updateFromPointer = (e: PointerEvent<HTMLDivElement>) => {
        const rect = padRef.current?.getBoundingClientRect();
        if (!rect) return;
        const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1);
        const ny = clamp(-(((e.clientY - rect.top) / rect.height) * 2 - 1));
        onChange({ x: round2(nx), y: round2(ny) });
    };

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (disabled) return;
        setDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromPointer(e);
    };

    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (dragging) updateFromPointer(e);
    };

    const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
        if (!dragging) return;
        setDragging(false);
        e.currentTarget.releasePointerCapture(e.pointerId);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return;
        const s = e.shiftKey ? 0.01 : 0.05;
        let nx = x;
        let ny = y;
        switch (e.key) {
            case "ArrowLeft": nx -= s; break;
            case "ArrowRight": nx += s; break;
            case "ArrowUp": ny += s; break;
            case "ArrowDown": ny -= s; break;
            default: return;
        }
        e.preventDefault();
        onChange({ x: round2(clamp(nx)), y: round2(clamp(ny)) });
    };

    const left = `${((x + 1) / 2) * 100}%`;
    const top = `${((1 - y) / 2) * 100}%`;
    const isDefault = x === defaultValue.x && y === defaultValue.y;

    return (
        <div className={`flex flex-col gap-2 ${disabled ? "opacity-40" : ""}`}>
            <div className="flex items-center justify-between gap-2">
                <span className={labelClass}>{label}</span>
                <div className="flex items-center gap-1.5">
                   
                    <button
                        type="button"
                        aria-label={`Reset ${label}`}
                        title="Reset"
                        disabled={disabled || isDefault}
                        onClick={() => onChange(defaultValue)}
                        className="flex size-6 items-center justify-center rounded-none border-2 border-primary bg-background text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none"
                    >
                        <RotateCcw className="size-3" strokeWidth={3} />
                    </button>
                </div>
            </div>

            <div
                ref={padRef}
                tabIndex={disabled ? -1 : 0}
                role="group"
                aria-label={label}
                aria-valuetext={`x ${signed(x)}, y ${signed(y)}`}
                title="Double-click to reset"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={onKeyDown}
                onDoubleClick={() => !disabled && onChange(defaultValue)}
                style={gridStyle}
                className={
                    "relative mx-auto aspect-square w-full max-w-[16rem] touch-none select-none overflow-hidden rounded-none border-2 border-primary bg-background outline-none " +
                    "transition-[transform,box-shadow] motion-reduce:transition-none " +
                    (disabled ? "cursor-not-allowed " : "cursor-crosshair ") +
                    "focus-visible:-translate-x-0.5 focus-visible:-translate-y-0.5 focus-visible:shadow-[4px_4px_0_0_var(--color-primary)] " +
                    (dragging ? "-translate-x-0.5 -translate-y-0.5 shadow-[4px_4px_0_0_var(--color-primary)]" : "")
                }
            >
                {/* center axes */}
                <div className="pointer-events-none absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-primary/50" />
                <div className="pointer-events-none absolute left-0 top-1/2 h-0.5 w-full -translate-y-1/2 bg-primary/50" />

                {/* guide lines through the thumb */}
                <div
                    className="pointer-events-none absolute top-0 h-full w-0.5 -translate-x-1/2 bg-primary"
                    style={{ left }}
                />
                <div
                    className="pointer-events-none absolute left-0 h-0.5 w-full -translate-y-1/2 bg-primary"
                    style={{ top }}
                />

                {/* edge labels */}
                {yLabels && (
                    <>
                        <span className={`${edgeLabelClass(y > DEAD_ZONE)} left-1/2 top-1 -translate-x-1/2`}>
                            {yLabels[1]}
                        </span>
                        <span className={`${edgeLabelClass(y < -DEAD_ZONE)} bottom-1 left-1/2 -translate-x-1/2`}>
                            {yLabels[0]}
                        </span>
                    </>
                )}
                {xLabels && (
                    <>
                        <span className={`${edgeLabelClass(x < -DEAD_ZONE)} left-1 top-1/2 -translate-y-1/2`}>
                            {xLabels[0]}
                        </span>
                        <span className={`${edgeLabelClass(x > DEAD_ZONE)} right-1 top-1/2 -translate-y-1/2`}>
                            {xLabels[1]}
                        </span>
                    </>
                )}

                {/* thumb: outer element positions, inner one presses */}
                <div
                    className="pointer-events-none absolute z-10 size-6 -translate-x-1/2 -translate-y-1/2"
                    style={{ left, top }}
                >
                    <div
                        className={
                            "size-full border-2 border-primary bg-primary transition-[transform,box-shadow] motion-reduce:transition-none " +
                            (dragging
                                ? "translate-x-0.5 translate-y-0.5 shadow-none"
                                : "shadow-[3px_3px_0_0_var(--color-muted-foreground)]")
                        }
                    />
                </div>
            </div>
        </div>
    );
};