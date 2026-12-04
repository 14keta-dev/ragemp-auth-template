/*

*/
type Handler = (...args: any[]) => void;

if (typeof window !== "undefined" && typeof (window as any).mp === "undefined") {
    const handlers = new Map<string, Set<Handler>>();

    (window as any).mp = {
        events: {
            add: (name: string, cb: Handler) => {
                if (!handlers.has(name)) handlers.set(name, new Set());
                handlers.get(name)!.add(cb);
            },
            remove: (name: string, cb?: Handler) => {
                if (cb) handlers.get(name)?.delete(cb);
                else handlers.delete(name);
            },
            call: (name: string, ...args: any[]) => {
                handlers.get(name)?.forEach((cb) => cb(...args));
            },
        },
        trigger: (name: string, ...args: any[]) => {
            console.log("[mock mp.trigger]", name, args);
        },
        invoke: (name: string, ...args: any[]) => {
            console.log("[mock mp.invoke]", name, args);
        },
        callProc: (name: string, ...args: any[]) => {
            console.log("[mock mp.callProc]", name, args);
            return Promise.resolve();
        },
    };
}

export { };

