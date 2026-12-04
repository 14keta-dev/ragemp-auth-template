import { z } from "zod";
import { CharacterGender, CHARACTER_AGE, CHARACTER_NAME } from "@shared";
import { GensData } from "../Dna/data";

export const AGE_MIN = CHARACTER_AGE.min;
export const AGE_MAX = CHARACTER_AGE.max;

const genId = z
    .number()
    .int()
    .min(0)
    .max(GensData.length - 1);

const name = (label: string) =>
    z
        .string()
        .trim()
        .min(CHARACTER_NAME.min, `${label} must be at least ${CHARACTER_NAME.min} characters long`)
        .max(CHARACTER_NAME.max, `${label} cannot exceed ${CHARACTER_NAME.max} characters`)
        .regex(CHARACTER_NAME.pattern, `${label} can only contain letters`);

export const dnaSchema = z.object({
    firstname: name("Firstname"),
    surname: name("Surname"),
    gender: z.nativeEnum(CharacterGender),
    age: z
        .number()
        .int("Age must be a whole number")
        .min(AGE_MIN, `Age must be ${AGE_MIN}-${AGE_MAX}`)
        .max(AGE_MAX, `Age must be ${AGE_MIN}-${AGE_MAX}`),

    shapeFirstId: genId,
    shapeSecondId: genId,
    skinFirstId: genId,
    skinSecondId: genId,

    shapeMix: z.number().min(0).max(1),
    skinMix: z.number().min(0).max(1),
});

export type DnaFormData = z.infer<typeof dnaSchema>;