import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, Min } from "class-validator";

export class CharacterIdParam {
    @ApiProperty({ type: "integer", minimum: 1, description: "Character id." })
    @Type(() => Number) 
    @IsInt() @Min(1)
    characterId: number;
}