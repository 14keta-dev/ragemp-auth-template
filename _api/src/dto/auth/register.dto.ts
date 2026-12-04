import { ALLOWED_DOMAIN_REGEX } from "@/utils";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsEmail, IsIP, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class RegisterAccountInput {
    @ApiProperty({ description: "3-32 characters: letters, numbers and underscores.", minLength: 3, maxLength: 32 })
    @Matches(/^[A-Za-z0-9_]+$/, { message: "Username may only contain letters, numbers and underscores" })
    @MaxLength(32, { message: "Username must be at most 32 characters" })
    @MinLength(3, { message: "Username must be at least 3 characters" })
    @IsString({ message: "Username must be a string" })
    username: string;

    @ApiProperty({
        description: "Valid email on an allowed domain. Trimmed and lowercased by the server.",
        format: "email",
        maxLength: 255,
    })
    @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
    @Matches(ALLOWED_DOMAIN_REGEX, { message: "Email domain is not allowed" })
    @IsEmail({}, { message: "Email must be a valid email address" })
    @MaxLength(255, { message: "Email must be at most 255 characters" })
    @IsString({ message: "Email must be a string" })
    email: string;

    @ApiProperty({ description: "8-72 characters.", minLength: 8, maxLength: 72 })
    @MaxLength(72, { message: "Password must be at most 72 characters" })
    @MinLength(8, { message: "Password must be at least 8 characters" })
    @IsString({ message: "Password must be a string" })
    password: string;

    @ApiProperty({ description: "Rockstar ID: digits only, 1-20 characters. Must be unique.", example: "123456789", maxLength: 20 })
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @Matches(/^\d+$/, { message: "Rockstar id may only contain digits" })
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
}