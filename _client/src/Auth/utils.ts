import { $browser } from "@/utils";

export type NavigateOptions = Parameters<typeof $browser.navigateTo>[0];

export function safely(label: string, fn: () => unknown) {
    try {
        fn();
    } catch (e) {
        console.log(e)
    }
}

let chain: Promise<unknown> = Promise.resolve();

export function navigate(options: NavigateOptions): Promise<unknown> {
    chain = chain
        .then(() => $browser.navigateTo(options))
        .catch((e) => console.log(e));
    return chain;
}