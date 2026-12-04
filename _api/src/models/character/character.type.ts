import { ApiProperty } from "@nestjs/swagger";

export enum Sex {
    male = "male",
    female = "female",
}

const Int = (description?: string) => ApiProperty({ type: "integer", description });
const Num = (description?: string) => ApiProperty({ type: "number", format: "float", description });

export class CharacterPositionType {
    @Num() x: number;
    @Num() y: number;
    @Num() z: number;
    @Num() heading: number;
}

export class CharacterAppearanceType {
    @ApiProperty() name: string;
    @ApiProperty() surname: string;
    @Int() age: number;
    @ApiProperty({ enum: Sex, enumName: "Sex" }) sex: Sex;

    // Dna
    @Int() shapeFirstId: number;
    @Int() shapeSecondId: number;
    @Int() skinFirstId: number;
    @Int() skinSecondId: number;
    @Num() shapeMix: number;
    @Num() skinMix: number;

    // Hair
    @Int() hairStyle: number;
    @Int() hairColor: number;
    @Int() browsStyle: number;
    @Int() browsColor: number;
    @Int() facialHair: number;
    @Int() facialColor: number;

    // Face
    @Num() noseWidth: number;
    @Num() noseHeight: number;
    @Num() noseLength: number;
    @Num() noseBridge: number;
    @Num() noseTip: number;
    @Num() noseBridgeShift: number;
    @Num() browHeight: number;
    @Num() browWidth: number;
    @Num() jawWidth: number;
    @Num() jawHeight: number;
    @Num() chinLength: number;
    @Num() chinPosition: number;
    @Num() chinWidth: number;
    @Num() chinShape: number;
    @Num() lips: number;
    @Num() cheeksWidth: number;
    @Num() cheekboneHeight: number;
    @Num() cheekboneWidth: number;
    @Num() eyes: number;

    // Body overlays
    @Int() ageingValue: number;
    @Num() ageingSaturation: number;
    @Int() blemishesValue: number;
    @Num() blemishesSaturation: number;
    @Int() bodyBlemishesValue: number;
    @Num() bodyBlemishesSaturation: number;
    @Int() sunDamageValue: number;
    @Num() sunDamageSaturation: number;
    @Int() molesValue: number;
    @Num() molesSaturation: number;

    // Clothes
    @Int() top: number;
    @Int() torso: number;
    @Int() legs: number;
    @Int() shoes: number;
}


export class CharacterType {
    @Int() id: number;
    @Int("Slot 0-2, unique per account.") slot: number;
    @Int() level: number;
    @ApiProperty({ description: 'Decimal as string, e.g. "1500.00".', example: "1500.00" }) cashBalance: string;
    @ApiProperty({ description: 'Decimal as string, e.g. "1500.00".', example: "1500.00" }) bankBalance: string;
    @ApiProperty({ type: () => CharacterPositionType }) position: CharacterPositionType;
    @ApiProperty({ type: () => CharacterAppearanceType }) appearance: CharacterAppearanceType;
}