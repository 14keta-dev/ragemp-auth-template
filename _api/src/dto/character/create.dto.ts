import { applyDecorators } from "@nestjs/common";
import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsIn, IsInt, IsNumber, IsObject, IsString, Matches, Max, Min, ValidateNested } from "class-validator";

const IntIn = (min: number, max: number) =>
    applyDecorators(ApiProperty({ type: "integer", minimum: min, maximum: max }), IsInt(), Min(min), Max(max));

const NumIn = (min: number, max: number) =>
    applyDecorators(ApiProperty({ type: "number", minimum: min, maximum: max }), IsNumber(), Min(min), Max(max));

const Nested = (type: () => any) =>
    applyDecorators(ApiProperty({ type }), IsObject(), ValidateNested(), Type(type));

const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);

const NAME_MIN = 3;
const NAME_MAX = 20;

export class DnaInput {
    @IntIn(0, 45) shapeFirstId: number;
    @IntIn(0, 45) shapeSecondId: number;
    @IntIn(0, 45) skinFirstId: number;
    @IntIn(0, 45) skinSecondId: number;
    @NumIn(0, 1) shapeMix: number;
    @NumIn(0, 1) skinMix: number;
}

export class HairInput {
    @IntIn(0, 200) hairStyle: number;
    @IntIn(0, 63) hairColor: number;
    @IntIn(0, 40) browsStyle: number;
    @IntIn(0, 63) browsColor: number;
    @IntIn(-1, 40) facialHair: number;
    @IntIn(0, 63) facialColor: number;
}

export class FaceInput {
    @NumIn(-1, 1) noseWidth: number;
    @NumIn(-1, 1) noseHeight: number;
    @NumIn(-1, 1) noseLength: number;
    @NumIn(-1, 1) noseBridge: number;
    @NumIn(-1, 1) noseTip: number;
    @NumIn(-1, 1) noseBridgeShift: number;
    @NumIn(-1, 1) browHeight: number;
    @NumIn(-1, 1) browWidth: number;
    @NumIn(-1, 1) jawWidth: number;
    @NumIn(-1, 1) jawHeight: number;
    @NumIn(-1, 1) chinLength: number;
    @NumIn(-1, 1) chinPosition: number;
    @NumIn(-1, 1) chinWidth: number;
    @NumIn(-1, 1) chinShape: number;
    @NumIn(-1, 1) lips: number;
    @NumIn(-1, 1) cheeksWidth: number;
    @NumIn(-1, 1) cheekboneHeight: number;
    @NumIn(-1, 1) cheekboneWidth: number;
    @NumIn(-1, 1) eyes: number;
}

function OverlayOf(max: number) {
    class Overlay {
        @IntIn(-1, max) value: number;
        @NumIn(0, 1) saturation: number;
    }
    return Overlay;
}
export class AgeingInput extends OverlayOf(14) { }
export class BlemishesInput extends OverlayOf(23) { }
export class BodyBlemishesInput extends OverlayOf(11) { }
export class SunDamageInput extends OverlayOf(10) { }
export class MolesInput extends OverlayOf(17) { }

export class BodyInput {
    @Nested(() => AgeingInput) ageing: AgeingInput;
    @Nested(() => BlemishesInput) blemishes: BlemishesInput;
    @Nested(() => BodyBlemishesInput) bodyBlemishes: BodyBlemishesInput;
    @Nested(() => SunDamageInput) sunDamage: SunDamageInput;
    @Nested(() => MolesInput) moles: MolesInput;
}

export class TopDataInput {
    @IntIn(0, 1000) top: number;
    @IntIn(0, 1000) torso: number;
}

export class ClothesInput {
    @Nested(() => TopDataInput) topData: TopDataInput;
    @IntIn(0, 1000) legs: number;
    @IntIn(0, 1000) shoes: number;
}

export class CreateCharacterInput {
    @ApiProperty({ minLength: NAME_MIN, maxLength: NAME_MAX, description: "First name, letters only." })
    @Transform(trim)
    @Matches(/^\p{L}{3,20}$/u, { message: `First name must be ${NAME_MIN}-${NAME_MAX} letters` })
    @IsString()
    name: string;

    @ApiProperty({ minLength: NAME_MIN, maxLength: NAME_MAX, description: "Last name, letters only." })
    @Transform(trim)
    @Matches(/^\p{L}{3,20}$/u, { message: `Last name must be ${NAME_MIN}-${NAME_MAX} letters` })
    @IsString()
    surname: string;

    @IntIn(18, 100) age: number;

    @ApiProperty({ enum: ["male", "female"] })
    @IsIn(["male", "female"], { message: "Sex must be male or female" })
    sex: "male" | "female";

    @Nested(() => DnaInput) dna: DnaInput;
    @Nested(() => HairInput) hair: HairInput;
    @Nested(() => FaceInput) face: FaceInput;
    @Nested(() => BodyInput) body: BodyInput;
    @Nested(() => ClothesInput) clothes: ClothesInput;
}