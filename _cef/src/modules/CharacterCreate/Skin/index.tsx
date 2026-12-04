import { Controller, useFormContext } from "react-hook-form";
import { CharacterDataType } from "@shared";
import { SKIN_OVERLAYS, useApplyValues, useCategorySync, type CharacterFormData } from "../shared/form";
import { FeatureSlider, PageShell, Section, Stepper } from "../shared/ui";
import { buildSkin, randomSkin } from "../shared/payloade";

export const SkinPage = () => {
    const { control } = useFormContext<CharacterFormData>();
    const apply = useApplyValues();
    useCategorySync(CharacterDataType.Body, buildSkin);

    return (
        <PageShell title="Skin" onRandomize={() => apply(randomSkin())}>
            {SKIN_OVERLAYS.map(({ name, label, max }) => (
                <Controller
                    key={name}
                    name={name}
                    control={control}
                    render={({ field }) => (
                        <Section title={label}>
                            <Stepper
                                label="Variant"
                                min={-1}
                                max={max}
                                value={field.value.value}
                                onChange={(value) => field.onChange({ ...field.value, value })}
                            />
                            <FeatureSlider
                                label="Intensity"
                                min={0}
                                max={1}
                                value={field.value.saturation}
                                disabled={field.value.value < 0}
                                defaultValue={1}
                                leftLabel="Subtle"
                                rightLabel="Strong"
                                onChange={(saturation) => field.onChange({ ...field.value, saturation })}
                                onBlur={field.onBlur}
                            />
                        </Section>
                    )}
                />
            ))}
        </PageShell>
    );
};