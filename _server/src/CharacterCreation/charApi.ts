import type { ApiCharacter } from "@/shared";
import { api, attempt } from "@/utils";
import type { CreateCharacterBody } from "./schema";

export type CreatedCharacter = ApiCharacter;

export const characterApi = {
    create: (player: PlayerMp, body: CreateCharacterBody) =>
        attempt(api.post<CreatedCharacter, CreateCharacterBody>("/characters", body, { player })),
};

export type CharacterApi = typeof characterApi;
