import { CreateCharacterInput } from '@/dto/character/create.dto';
import { Sex } from '@/models';
import { BadRequestException } from '@nestjs/common';

export const MAX_CHARACTERS = 3;

export const ALLOWED = {
    [Sex.male]: {
        hairStyle: [1, 15, 70],
        facialHair: [-1, 0, 1, 2],
        top: [15, 14, 9, 17],
        torso: [15, 1, 0, 5],
        legs: [14, 7, 0],
        shoes: [1, 5, 6],
    },
    [Sex.female]: {
        hairStyle: [1, 14, 36],
        facialHair: [-1],
        top: [15, 23, 395, 5],
        torso: [15, 0, 4],
        legs: [1, 4, 8],
        shoes: [3, 5, 0],
    },
} as const;

const ALLOWED_COLORS = [0, 5, 14, 61, 62]; 
const ALLOWED_BROWS_STYLE = [0, 6, 9];

const MAX_BODY: Record<string, number> = {
    ageing: 14,
    blemishes: 23,
    bodyBlemishes: 11,
    sunDamage: 10,
    moles: 17,
};

const fail = (field: string): never => {
    throw new BadRequestException(`Invalid value for ${field}`);
};

const oneOf = (list: readonly number[], v: number, field: string) => {
    if (!list.includes(v)) fail(field);
};

export function validateCharacterRules(input: CreateCharacterInput): void {
    const { sex, hair, body, clothes } = input;
    const allowed = ALLOWED[sex];

    // hair
    oneOf(allowed.hairStyle, hair.hairStyle, 'hair.hairStyle');
    oneOf(allowed.facialHair, hair.facialHair, 'hair.facialHair');
    oneOf(ALLOWED_COLORS, hair.hairColor, 'hair.hairColor');
    oneOf(ALLOWED_COLORS, hair.browsColor, 'hair.browsColor');
    oneOf(ALLOWED_COLORS, hair.facialColor, 'hair.facialColor');
    oneOf(ALLOWED_BROWS_STYLE, hair.browsStyle, 'hair.browsStyle');

    // body overlays
    for (const [key, max] of Object.entries(MAX_BODY)) {
        const v = (body as unknown as Record<string, { value: number }>)[key].value;
        if (v < -1 || v > max) fail(`body.${key}.value`);
    }

    // clothes
    const { topData } = clothes;
    oneOf(allowed.top, topData.top, 'clothes.topData.top');
    oneOf(allowed.torso, topData.torso, 'clothes.topData.torso');
    oneOf(allowed.legs, clothes.legs, 'clothes.legs');
    oneOf(allowed.shoes, clothes.shoes, 'clothes.shoes');
}