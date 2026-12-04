import { ApiProperty } from "@nestjs/swagger";

export class AuthedUserType {
    @ApiProperty({ description: "Account id", format: "uuid" })
    id: string;

    @ApiProperty({ description: "Username of the authed account" })
    username: string;
}