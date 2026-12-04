import { DrizzleService } from "@/db/drizzle.service";
import { characters } from "@/db/schema";
import { Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";

@Injectable()
export class RageServerService {
    constructor(private readonly dbService: DrizzleService) { };

    async saveCharacterPosition(characterId: number, p: { x: number, y: number, z: number, heading: number }, health: number, armour: number) {
        const update = await this.dbService.db
            .update(characters)
            .set({
                position: { x: p.x, y: p.y, z: p.z, heading: p.heading },
                health: health,
                armour: armour
            })
            .where(eq(characters.id, characterId))
            .returning({ id: characters.id });

        if (update.length === 0) throw new NotFoundException("Character not found")
    }
}