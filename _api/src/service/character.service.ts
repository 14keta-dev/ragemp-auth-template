import { DrizzleService } from "@/db/drizzle.service";
import { accounts, characterAppearance, characters } from "@/db/schema";
import { CreateCharacterInput } from "@/dto/character/create.dto";
import { Sex } from "@/models";
import { ConflictException, HttpException, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";

const MAX_CHARACTERS_PER_ACCOUNT = 3;
const PG_UNIQUE_VIOLATION = "23505";

const firstFreeSlot = (takenSlots: number[]) => {
    const taken = new Set(takenSlots);
    let slot = 0;
    while (taken.has(slot)) slot++;
    return slot;
};

const flattenBody = (b: CreateCharacterInput["body"]) => ({
    ageingValue: b.ageing.value,
    ageingSaturation: b.ageing.saturation,
    blemishesValue: b.blemishes.value,
    blemishesSaturation: b.blemishes.saturation,
    bodyBlemishesValue: b.bodyBlemishes.value,
    bodyBlemishesSaturation: b.bodyBlemishes.saturation,
    sunDamageValue: b.sunDamage.value,
    sunDamageSaturation: b.sunDamage.saturation,
    molesValue: b.moles.value,
    molesSaturation: b.moles.saturation,
});

@Injectable()
export class CharacterService {
    constructor(private readonly dbService: DrizzleService) { }

    async create(accountId: string, input: CreateCharacterInput) {
        try {
            const characterId = await this.dbService.db.transaction(async (tx) => {
                await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update");

                const taken = await tx
                    .select({ slot: characters.slot })
                    .from(characters)
                    .where(eq(characters.accountId, accountId));

                const slot = firstFreeSlot(taken.map((r) => r.slot));
                if (slot >= MAX_CHARACTERS_PER_ACCOUNT) throw new ConflictException("Character limit reached");

                const [character] = await tx
                    .insert(characters)
                    .values({ accountId, slot })
                    .returning({ id: characters.id });

                await tx.insert(characterAppearance).values({
                    ...input.dna,
                    ...input.hair,
                    ...input.face,
                    ...flattenBody(input.body),

                    top: input.clothes.topData.top,
                    torso: input.clothes.topData.torso,
                    legs: input.clothes.legs,
                    shoes: input.clothes.shoes,

                    characterId: character.id,
                    name: input.name,
                    surname: input.surname,
                    age: input.age,
                    sex: input.sex,
                });

                return character.id;
            });

            const [row] = await this.dbService.db
                .select({ character: characters, appearance: characterAppearance })
                .from(characters)
                .innerJoin(characterAppearance, eq(characterAppearance.characterId, characters.id))
                .where(and(eq(characters.id, characterId), eq(characters.accountId, accountId)))
                .limit(1);

            return { ...row.character, appearance: { ...row.appearance, sex: row.appearance.sex as Sex } };
        } catch (error) {
            if (error instanceof HttpException) throw error;
            const pgCode = (error as any)?.code ?? (error as any)?.cause?.code;
            if (pgCode === PG_UNIQUE_VIOLATION) throw new ConflictException("A character with this name already exists");
            throw error;
        }
    }
}