import type { EventBus } from '@/shared';

declare global {
    interface PlayerMp {
        _id: number | null;
        accountId?: string;
        characterIds?: number[];
        eventBus: EventBus;
        character?: {
            id: number;
            slot: number;
            name: string;
            surname: string;
            sex: "male" | "female";
        };
    }

    type RPCEvent = {
        environment: string;
        id?: string;
        player?: PlayerMp;
    };
}

export { };