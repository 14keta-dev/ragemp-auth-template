export type HookHandler<T> = (...args: any[]) => T;

interface Hook<T> {
    handler: HookHandler<T>;
    priority: number;
}

export class EventBus {
    private eventsHandlers = new Map<string, Hook<any>[]>();
    private asyncEventsHandlers = new Map<string, Hook<any>[]>();

    call<T>(name: string, ...args: any[]): T[] {
        try {
            const hookHandlers = this.eventsHandlers.get(name);
            if (hookHandlers) {
                return hookHandlers
                    .map(hook => hook.handler(...args))
                    .filter(result => result != null);
            }
            return [];
        } catch (e) {
            console.error('EventBus error: ', e);
            return [];
        }
    }

    async callAsync<T>(name: string, ...args: any[]): Promise<T[]> {
        try {
            const hookHandlers = this.asyncEventsHandlers.get(name);
            if (hookHandlers) {
                return (await Promise.all(hookHandlers.map(hook => hook.handler(...args))))
                    .filter(result => result != null);
            }
            return [];
        } catch (e) {
            console.error('EventBus error callAsync: ', e);
            return []; 
        }
    }

    register<T>(name: string, handler: HookHandler<T>, priority: number = 100) {
        this.addHook(this.eventsHandlers, name, handler, priority);
    }

    registerAsync<T>(name: string, handler: HookHandler<Promise<T>>, priority: number = 100) {
        this.addHook(this.asyncEventsHandlers, name, handler, priority);
    }

    unregister(name: string, handler: HookHandler<any>) {
        this.removeHook(this.eventsHandlers, name, handler);
        this.removeHook(this.asyncEventsHandlers, name, handler);
    }

    private addHook<T>(
        map: Map<string, Hook<any>[]>,
        name: string,
        handler: HookHandler<T>,
        priority: number
    ) {
        let hooks = map.get(name);
        if (!hooks) {
            hooks = [];
            map.set(name, hooks);
        }
        hooks.push({ handler, priority });
        hooks.sort((a, b) => a.priority - b.priority);
    }

    private removeHook(map: Map<string, Hook<any>[]>, name: string, handler: HookHandler<any>) {
        const hooks = map.get(name);
        if (!hooks) return;

        const idx = hooks.findIndex(hook => hook.handler === handler);
        if (idx !== -1) hooks.splice(idx, 1);
    }
}