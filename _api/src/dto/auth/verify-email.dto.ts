import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsString, IsUUID, Matches } from "class-validator";

export class VerifyEmailInput {
    @ApiProperty({ description: "Account id returned by the register endpoint.", format: "uuid" })
    @IsUUID(undefined, { message: "Account id must be a valid UUID" })
    accountId: string;

    @ApiProperty({ description: "6-digit code sent by email.", example: "042917", pattern: "^\\d{6}$" })
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @Matches(/^\d{6}$/, { message: "Code must be 6 digits" })
    @IsString({ message: "Code must be a string" })
    code: string;
}