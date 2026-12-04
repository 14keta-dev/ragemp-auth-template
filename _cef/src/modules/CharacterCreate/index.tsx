import type { FC } from "react";
import React from "react";
import { FormProvider, useWatch } from "react-hook-form";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { CharacterDataType } from "@shared";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DnaPage } from "./Dna/Dna";
import { useCharacterForm, type CharacterFormData } from "./shared/form";
import { buildClothes, buildDna, buildFace, buildHair, buildSkin } from "./shared/payloade";
import { callSave, callUpdateCategory, callUpdateData, callUpdateGender } from "./updateData";
import { FacePage } from "./Face";
import { SkinPage } from "./Skin";
import { HairPage } from "./Hair";
import { ClothesPage } from "./Clothes";

const PAGES = ["dna", "face", "skin", "hair", "clothes"] as const;
export type CharacterCreatePage = (typeof PAGES)[number];

const PAGE_CATEGORY: Record<CharacterCreatePage, CharacterDataType> = {
    dna: CharacterDataType.Dna,
    face: CharacterDataType.Face,
    skin: CharacterDataType.Body,
    hair: CharacterDataType.Hair,
    clothes: CharacterDataType.Clothes,
};

const CATEGORY_BUILDERS: [CharacterDataType, (v: CharacterFormData) => unknown][] = [
    [CharacterDataType.Dna, buildDna],
    [CharacterDataType.Face, buildFace],
    [CharacterDataType.Body, buildSkin],
    [CharacterDataType.Hair, buildHair],
    [CharacterDataType.Clothes, buildClothes],
];

const SYNC_ALL_DELAY_MS = 50;

const btnClass =
    "h-12 flex-1 rounded-none border-2 border-primary font-mono text-sm font-black uppercase tracking-wide " +
    "transition-[transform,box-shadow,background-color,color] motion-reduce:transition-none " +
    "disabled:opacity-40 disabled:pointer-events-none";

const scrollAreaClass =
    "min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-7 py-7 " +
    "[scrollbar-gutter:stable] " +
    "[&::-webkit-scrollbar]:w-3 " +
    "[&::-webkit-scrollbar-track]:border-l-2 [&::-webkit-scrollbar-track]:border-primary [&::-webkit-scrollbar-track]:bg-background " +
    "[&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-primary [&::-webkit-scrollbar-thumb]:bg-primary";

export const CharacterCreate: FC = () => {
    const form = useCharacterForm();
    const { getValues } = form;
    const [index, setIndex] = React.useState(0);
    const scrollRef = React.useRef<HTMLDivElement>(null);
    const page = PAGES[index];

    const isFirst = index === 0;
    const isLast = index === PAGES.length - 1;

    const gender = useWatch({ control: form.control, name: "gender" });
    React.useEffect(() => {
        callUpdateGender(gender);
    }, [gender]);

    React.useEffect(() => {
        const t = setTimeout(() => {
            const values = getValues();
            CATEGORY_BUILDERS.forEach(([type, build]) => callUpdateData(type, build(values)));
        }, SYNC_ALL_DELAY_MS);
        return () => clearTimeout(t);
    }, [gender, getValues]);

    React.useEffect(() => {
        scrollRef.current?.scrollTo({ top: 0 });
        callUpdateCategory(PAGE_CATEGORY[page]);
    }, [page]);

    const next = async () => {
        if (page === "dna" && !(await form.trigger(["firstname", "surname", "age"]))) return;
        setIndex((i) => Math.min(i + 1, PAGES.length - 1));
    };
    const back = () => setIndex((i) => Math.max(i - 1, 0));

    const finish = form.handleSubmit(
        (data: CharacterFormData) => {
            callSave({ firstName: data.firstname, lastName: data.surname, age: data.age });
        },
        () => setIndex(0),
    );

    const renderPage = (): React.ReactNode => {
        switch (page) {
            case "dna": return <DnaPage />;
            case "face": return <FacePage />;
            case "skin": return <SkinPage />;
            case "hair": return <HairPage />;
            case "clothes": return <ClothesPage />;
        }
    };

    return (
        <FormProvider {...form}>
            <div className="flex h-screen w-full items-center justify-start p-8">
                <Card className="flex h-[85vh] w-[25vw] min-w-[22rem] flex-col gap-0 overflow-hidden rounded-none border-2 border-primary bg-card py-0 shadow-[10px_10px_0_0_var(--color-primary)]">
                    <CardContent ref={scrollRef} className={scrollAreaClass}>
                        {renderPage()}
                    </CardContent>

                    <CardFooter className="shrink-0 gap-3 border-t-2 border-primary px-7 py-4">
                        <Button
                            type="button"
                            onClick={back}
                            disabled={isFirst}
                            className={`${btnClass} bg-background text-primary hover:bg-primary hover:text-primary-foreground`}
                        >
                            <ArrowLeft className="size-4" strokeWidth={3} />
                            Back
                        </Button>
                        <Button
                            type="button"
                            onClick={isLast ? finish : next}
                            className={`${btnClass} bg-primary text-primary-foreground shadow-[4px_4px_0_0_var(--color-muted-foreground)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--color-primary)] active:translate-x-1 active:translate-y-1 active:shadow-none`}
                        >
                            {isLast ? "Finish" : "Next"}
                            {isLast
                                ? <Check className="size-4" strokeWidth={3} />
                                : <ArrowRight className="size-4" strokeWidth={3} />}
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </FormProvider>
    );
};