export type handlerFunction = (...args: any) => void;
type handlerWithPriority = { handler: handlerFunction, priority: number };

declare const mp: { console?: { logError(message: string): void } } | undefined;

const logError = (message: string, error: unknown) => {
    const text = `${message}: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`;
    if (typeof mp !== "undefined" && mp?.console?.logError) mp.console.logError(text);
    else if (typeof console !== "undefined") console.error(text);
};

export class BaseEvent {
    private readonly _eventName: string;
    private readonly handlers: handlerWithPriority[];

    constructor(eventName: string) {
        this._eventName = eventName;
        this.handlers = [];
    }

    get eventName(): string {
        return this._eventName;
    }

    addHandler(handler: handlerFunction, priority: number = 100) {
        if (this.handlers.find((item) => item.handler === handler)) {
            return;
        }

        this.handlers.push({ handler, priority });
        this.handlers.sort((a, b) => b.priority - a.priority);
    }

    executeHandlers(...args: any[]) {
        for (const { handler } of [...this.handlers]) {
            try {
                const result = handler(...args) as unknown;
                if (result instanceof Promise) {
                    result.catch((error) => logError(`[event] async handler for "${this._eventName}" failed`, error));
                }
            } catch (error) {
                logError(`[event] handler for "${this._eventName}" failed`, error);
            }
        }
    }
}