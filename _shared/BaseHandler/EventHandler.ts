import { BaseEvent } from "./BaseEvents";

declare const mp: {
    events: {
        add(eventName: string, handler: (...args: any[]) => void): void;
    };
};

const baseEventStorage = new Map<string, BaseEvent>();

const mpListeners = new Set<string>();

export class BaseEventHandler {
    static unregisterEvent(eventName: string) {
        baseEventStorage.delete(eventName);
    }

    static get(eventName: string): BaseEvent {
        let baseEvent = baseEventStorage.get(eventName);

        if (!baseEvent) {
            baseEvent = new BaseEvent(eventName);
            baseEventStorage.set(eventName, baseEvent);

            if (!mpListeners.has(eventName)) {
                mpListeners.add(eventName);
                mp.events.add(eventName, (...args: any[]) => {
                    baseEventStorage.get(eventName)?.executeHandlers(...args);
                });
            }
        }

        return baseEvent;
    }

    static getAllEvents() {
        return [...baseEventStorage.keys()];
    }
}