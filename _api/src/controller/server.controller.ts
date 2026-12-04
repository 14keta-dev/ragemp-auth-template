import { Body, Controller, HttpCode, HttpStatus, Param, Put } from "@nestjs/common";
import {
    ApiBadRequestResponse,
    ApiNoContentResponse,
    ApiNotFoundResponse,
    ApiOperation,
    ApiSecurity,
    ApiTags,
} from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { CharacterIdParam, CharacterPositionInput } from "@/dto";
import { RageServerService } from "@/service";
import { Public } from "@/common/acess-token.guard";

@ApiTags("server")
@ApiSecurity("server-key")
@Public()
@Controller("server")
export class RageServerController {
    constructor(private readonly service: RageServerService) { }

    @Put(":characterId/position")
    @SkipThrottle()
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({
        summary: "Save a character's position",
        description: "Records the player's last position when they leave the game. Idempotent.",
    })
    @ApiNoContentResponse({ description: "Position saved." })
    @ApiBadRequestResponse({ description: "Validation failed." })
    @ApiNotFoundResponse({ description: "Character not found." })
    async savePosition(
        @Param() { characterId }: CharacterIdParam,
        @Body() data: CharacterPositionInput,
    ) {
        await this.service.saveCharacterPosition(characterId, data, data.health, data.armour);
    }
}