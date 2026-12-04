import { Body, Controller, Post } from "@nestjs/common";
import {
    ApiBadRequestResponse,
    ApiBearerAuth,
    ApiConflictResponse,
    ApiCreatedResponse,
    ApiForbiddenResponse,
    ApiNotFoundResponse,
    ApiOperation,
    ApiSecurity,
    ApiTags,
    ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { CreateCharacterInput } from "@/dto/character/create.dto";
import { CharacterType } from "@/models";
import { CharacterService } from "@/service";
import { Auth } from "@/common/acess-token.guard";
import type { AuthContext } from "@/common/acess-token.guard";

@ApiTags("characters")
@ApiSecurity("server-key")
@Controller("characters")
export class CharacterController {
    constructor(private readonly characterService: CharacterService) { }

    @Post()
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @ApiBearerAuth('access-token')
    @ApiOperation({
        summary: 'Create a character',
        description: 'Creates a character with its appearance in the first free slot (max 3 per account).',
    })
    @ApiCreatedResponse({ type: CharacterType })
    @ApiBadRequestResponse({ description: 'Validation failed.' })
    @ApiConflictResponse({ description: 'Character limit reached, or the name is already taken.' })
    create(@Auth() auth: AuthContext, @Body() input: CreateCharacterInput) {
        return this.characterService.create(auth.accountId, input);
    }
}