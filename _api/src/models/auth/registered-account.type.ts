import { ApiProperty } from "@nestjs/swagger";

export class RegisteredAccountType {
    @ApiProperty({ description: 'Unique account ID.', format: 'uuid' })
    id: string;

    @ApiProperty({ description: 'Username as registered.' })
    username: string;

    @ApiProperty({ description: 'Normalized (lowercased) email. A verification code was sent here.' })
    email: string;
}