import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
    IsBoolean,
    IsIP,
    IsOptional,
    IsString,
    MaxLength,
    MinLength,
    ValidateIf,
} from "class-validator";

export class LoginAccountInput {
    @ApiProperty({ description: "Account username.", minLength: 1, maxLength: 32 })
    @MaxLength(32, { message: "Username must be at most 32 characters" })
    @MinLength(1, { message: "Username must not be empty" })
    @IsString({ message: "Username must be a string" })
    username: string;

    @ApiProperty({ description: "Account password.", minLength: 1, maxLength: 72 })
    @MaxLength(72, { message: "Password must be at most 72 characters" })
    @MinLength(1, { message: "Password must not be empty" })
    @IsString({ message: "Password must be a string" })
    password: string;

    @ApiProperty({ description: "Rockstar ID of the connecting player, sent by the game server.", maxLength: 20 })
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @MaxLength(20, { message: "Rockstar id must be at most 20 characters" })
    @MinLength(1, { message: "Rockstar id must not be empty" })
    @IsString({ message: "Rockstar id must be a string" })
    rockstarId: string;

    @ApiProperty({ description: "Player IP address (IPv4 or IPv6), sent by the game server.", example: "203.0.113.7" })
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @IsIP(undefined, { message: "Ip must be a valid IPv4 or IPv6 address" })
    @MaxLength(45, { message: "Ip must be at most 45 characters" })
    @MinLength(7, { message: "Ip must be at least 7 characters" })
    @IsString({ message: "Ip must be a string" })
    ip: string;

    @ApiProperty({
        required: false,
        description: "Issue a session token so the player is not asked to log in next time.",
    })
    @IsOptional()
    @IsBoolean({ message: "rememberMe must be a boolean" })
    rememberMe?: boolean;

    @ApiProperty({
        required: false,
        description: "player.serial. Required when rememberMe is true.",
        maxLength: 255,
    })
    @ValidateIf((o: LoginAccountInput) => o.rememberMe === true)
    @MaxLength(255, { message: "Serial must be at most 255 characters" })
    @MinLength(1, { message: "Serial must not be empty" })
    @IsString({ message: "Serial must be a string" })
    serial?: string;
}