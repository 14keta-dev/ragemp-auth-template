import { Controller, useFormContext } from "react-hook-form";
import { CharacterDataType, CharacterGender } from "@shared";
import { Mars, Venus } from "lucide-react";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useApplyValues, useCategorySync, type CharacterFormData } from "../shared/form";
import { AGE_MAX, AGE_MIN } from "../shared/dnaSchema";
import { buildDna, randomDna } from "../shared/payloade";
import { MixSlider, PageShell, labelClass } from "../shared/ui";
import { ParentSelectDialog } from "./ParentSelect";

const inputClass =
    "h-12 rounded-none border-2 border-primary bg-background font-mono text-sm shadow-none " +
    "focus-visible:ring-0 focus-visible:border-primary " +
    "focus-visible:shadow-[4px_4px_0_0_var(--color-primary)] " +
    "transition-shadow motion-reduce:transition-none";
const errorClass = "font-mono text-xs font-bold uppercase";

const ageInputClass =
    `${inputClass} text-center text-base font-black ` +
    "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const BLOCKED_AGE_KEYS = ["e", "E", "+", "-", ".", ","];

const GENDER_OPTIONS = [
    { label: "Male", value: CharacterGender.Male, Icon: Mars },
    { label: "Female", value: CharacterGender.Female, Icon: Venus },
];

const NAME_FIELDS = [
    { name: "firstname", label: "Firstname" },
    { name: "surname", label: "Surname" },
] as const;

export const DnaPage = () => {
    const { control, setValue } = useFormContext<CharacterFormData>();
    const apply = useApplyValues();
    useCategorySync(CharacterDataType.Dna, buildDna);

    return (
        <PageShell title="DNA" onRandomize={() => apply(randomDna())}>
            <FieldGroup className="gap-6">
                {/* Names */}
                <div className="grid grid-cols-2 gap-4">
                    {NAME_FIELDS.map(({ name, label }) => (
                        <Controller
                            key={name}
                            name={name}
                            control={control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor={name} className={labelClass}>
                                        {label}
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id={name}
                                        type="text"
                                        className={inputClass}
                                        aria-invalid={fieldState.invalid}
                                        autoComplete="off"
                                        autoCapitalize="words"
                                    />
                                    {fieldState.invalid && (
                                        <FieldError className={errorClass}>
                                            {fieldState.error?.message}
                                        </FieldError>
                                    )}
                                </Field>
                            )}
                        />
                    ))}
                </div>

                {/* Gender + age */}
                <div className="grid grid-cols-2 gap-4">
                    <Controller
                        name="gender"
                        control={control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel className={labelClass}>Gender</FieldLabel>
                                <div
                                    role="radiogroup"
                                    aria-label="Gender"
                                    aria-invalid={fieldState.invalid}
                                    className="grid w-full grid-cols-2 overflow-hidden rounded-none border-2 border-primary shadow-[4px_4px_0_0_var(--color-muted-foreground)]"
                                >
                                    {GENDER_OPTIONS.map(({ label, value, Icon }, i) => {
                                        const isActive = field.value === value;

                                        return (
                                            <button
                                                key={label}
                                                type="button"
                                                role="radio"
                                                aria-checked={isActive}
                                                aria-label={label}
                                                onClick={() => field.onChange(value)}
                                                onBlur={field.onBlur}
                                                className={`flex h-12 items-center justify-center font-mono transition-[background-color,color] motion-reduce:transition-none ${i === 0 ? "border-r-2 border-primary" : ""
                                                    } ${isActive
                                                        ? "bg-primary text-primary-foreground"
                                                        : "bg-background text-primary hover:bg-muted"
                                                    }`}
                                            >
                                                <Icon className="size-5" strokeWidth={3} />
                                            </button>
                                        );
                                    })}
                                </div>
                                {fieldState.invalid && (
                                    <FieldError className={errorClass}>{fieldState.error?.message}</FieldError>
                                )}
                            </Field>
                        )}
                    />

                    <Controller
                        name="age"
                        control={control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="age" className={labelClass}>
                                    Age
                                </FieldLabel>
                                <Input
                                    id="age"
                                    name={field.name}
                                    ref={field.ref}
                                    onBlur={field.onBlur}
                                    type="number"
                                    inputMode="numeric"
                                    min={AGE_MIN}
                                    max={AGE_MAX}
                                    step={1}
                                    placeholder={`${AGE_MIN}-${AGE_MAX}`}
                                    className={ageInputClass}
                                    aria-invalid={fieldState.invalid}
                                    autoComplete="off"
                                    value={field.value || ""}
                                    onKeyDown={(e) => {
                                        if (BLOCKED_AGE_KEYS.includes(e.key)) e.preventDefault();
                                    }}
                                    onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                                />
                                {fieldState.invalid && (
                                    <FieldError className={errorClass}>{fieldState.error?.message}</FieldError>
                                )}
                            </Field>
                        )}
                    />
                </div>

                {/* Parents */}
                <div className="grid grid-cols-2 gap-4">
                    <Controller
                        name="shapeFirstId"
                        control={control}
                        render={({ field }) => (
                            <Field>
                                <FieldLabel className={labelClass}>Father</FieldLabel>
                                <ParentSelectDialog
                                    parent="father"
                                    selected={field.value}
                                    onSelect={(id) => {
                                        field.onChange(id);
                                        setValue("skinFirstId", id);
                                    }}
                                />
                            </Field>
                        )}
                    />

                    <Controller
                        name="shapeSecondId"
                        control={control}
                        render={({ field }) => (
                            <Field>
                                <FieldLabel className={labelClass}>Mother</FieldLabel>
                                <ParentSelectDialog
                                    parent="mother"
                                    selected={field.value}
                                    onSelect={(id) => {
                                        field.onChange(id);
                                        setValue("skinSecondId", id);
                                    }}
                                />
                            </Field>
                        )}
                    />

                    <Controller
                        name="shapeMix"
                        control={control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel className={labelClass}>Similarity</FieldLabel>
                                <MixSlider
                                    value={field.value}
                                    onChange={field.onChange}
                                    onBlur={field.onBlur}
                                    display="split"
                                    description="Choose which parent your character looks more like"
                                />
                                {fieldState.invalid && (
                                    <FieldError className={errorClass}>{fieldState.error?.message}</FieldError>
                                )}
                            </Field>
                        )}
                    />

                    <Controller
                        name="skinMix"
                        control={control}
                        render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                                <FieldLabel className={labelClass}>Skin color</FieldLabel>
                                <MixSlider
                                    value={field.value}
                                    onChange={field.onChange}
                                    onBlur={field.onBlur}
                                    display="none"
                                    leftLabel="Father's skin"
                                    rightLabel="Mother's skin"
                                    description="Choose whose skin color your character borrows"
                                />
                                {fieldState.invalid && (
                                    <FieldError className={errorClass}>{fieldState.error?.message}</FieldError>
                                )}
                            </Field>
                        )}
                    />
                </div>
            </FieldGroup>
        </PageShell>
    );
};