import { ApiProperty } from "@nestjs/swagger";
import { AuthedUserType } from "./user.type.js";
import { CharacterType } from "../character/character.type.js";


export class LoginResultType {
    @ApiProperty({ type: () => AuthedUserType })
    account: AuthedUserType;

    @ApiProperty({ type: () => [CharacterType], description: "Characters ordered by slot." })
    characters: CharacterType[];

    @ApiProperty({
        required: false,
        nullable: true,
        description: "Session token to store client-side. Present when rememberMe was set, or on resume (rotated).",
    })
    sessionToken?: string;

    @ApiProperty({
        description: "Send as `Authorization: Bearer <accessToken>` on all other routes. Keep it server-side only.",
    })
    accessToken: string;
}