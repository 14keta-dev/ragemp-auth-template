
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsIP, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class ResumeSessionInput {
    @ApiProperty({ description: "Session token issued by login or the previous resume.", pattern: "^[a-f0-9]{64}$" })
    @Matches(/^[a-f0-9]{64}$/, { message: "Invalid session token" })
    @IsString()
    token: string;

    @ApiProperty({ description: "Rockstar ID of the connecting player, sent by the game server.", maxLength: 20 })
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @MaxLength(20) @MinLength(1) @IsString()
    rockstarId: string;

    @ApiProperty({ description: "Player hardware serial (player.serial), sent by the game server.", maxLength: 255 })
    @MaxLength(255) @MinLength(1) @IsString()
    serial: string;

    @ApiProperty({ description: "Player IP address, sent by the game server.", example: "203.0.113.7" })
    @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
    @IsIP(undefined, { message: "Ip must be a valid IPv4 or IPv6 address" })
    ip: string;
}

export class RevokeSessionInput {
    @ApiProperty({ pattern: "^[a-f0-9]{64}$" })
    @Matches(/^[a-f0-9]{64}$/, { message: "Invalid session token" })
    @IsString()
    token: string;
}