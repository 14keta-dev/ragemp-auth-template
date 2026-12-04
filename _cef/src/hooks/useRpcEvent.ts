import { useEffect, useLayoutEffect, useRef } from "react";
import rpc from "rage-rpc";

export function useRpcEvent<T = unknown>(name: string, handler: (payload: T) => void) {
    const ref = useRef(handler);

    useLayoutEffect(() => {
        ref.current = handler;
    });

    useEffect(() => {
        rpc.register(name, (payload: T) => {
            ref.current(payload);
        });
        return () => rpc.unregister(name);
    }, [name]);
}