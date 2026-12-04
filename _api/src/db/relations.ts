
import { defineRelations } from 'drizzle-orm';
import * as schema from './schema/index';

export const relations = defineRelations(schema, (r) => ({
    accounts: {
        characters: r.many.characters(),
    },
    characters: {
        account: r.one.accounts({
            from: r.characters.accountId,
            to: r.accounts.id,
        }),
        appearance: r.one.characterAppearance(),
    },
    characterAppearance: {
        character: r.one.characters({
            from: r.characterAppearance.characterId,
            to: r.characters.id,
        }),
    },
}));