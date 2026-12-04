import { ApiProperty } from "@nestjs/swagger";
import { IsNumber, Max, Min } from "class-validator";

export class CharacterPositionInput {
    @ApiProperty({ type: "number" }) @IsNumber() x: number;
    @ApiProperty({ type: "number" }) @IsNumber() y: number;
    @ApiProperty({ type: "number" }) @IsNumber() z: number;
    @ApiProperty({ type: "number" }) @IsNumber() health: number;
    @ApiProperty({ type: "number" }) @IsNumber() armour: number;

    @ApiProperty({ type: "number", minimum: -360, maximum: 360 })
    @IsNumber() @Min(-360) @Max(360)
    heading: number;
}