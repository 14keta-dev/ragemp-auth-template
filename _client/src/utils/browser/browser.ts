import { AppRoutePath, CEF_NAVIGATE_EVENT } from "@/shared";
import rpc from "rage-rpc";

const IS_DEV = __IS_DEV__;
const DEV_URL = "http://localhost:5173/";
const PROD_URL = "package://cef/index.html";

const RPC_NOT_READY = "PROCEDURE_NOT_FOUND";
const NAVIGATE_RETRY_MS = 200;
const NAVIGATE_MAX_RETRIES = 50;
const CURSOR_SHOW_DELAY_MS = 300;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export type NavigateOptions = { to: AppRoutePath; state?: unknown };

class Browser {
    private readonly browser: BrowserMp;
    private navigationId = 0;
    private cursorTimer: ReturnType<typeof setTimeout> | null = null;

    constructor() {
        this.browser = mp.browsers.new(IS_DEV ? DEV_URL : PROD_URL);

        mp.gui.chat.show(false);
        this.browser.markAsChat();
    }

    init() {
        return this.browser;
    }

    openChat(state: boolean) {
        this.browser.call("chat:active", state);
    }

    async navigateTo({ to, state }: NavigateOptions, retries = NAVIGATE_MAX_RETRIES): Promise<boolean> {
        const id = ++this.navigationId;

        for (let attempt = 0; attempt < retries; attempt++) {
            if (id !== this.navigationId) return false;

            try {
                await rpc.callBrowsers(CEF_NAVIGATE_EVENT, { to, state });
                return true;
            } catch (e) {
                if (e !== RPC_NOT_READY) {
                    mp.console.logError(`CEF navigation to ${to} failed: ${e}`);
                    return false;
                }
                await sleep(NAVIGATE_RETRY_MS);
            }
        }

        return false;
    }

    enableCursor(enable: boolean) {
        if (this.cursorTimer !== null) {
            clearTimeout(this.cursorTimer);
            this.cursorTimer = null;
        }

        if (!enable) {
            mp.gui.cursor.show(false, false);
            return;
        }

        this.cursorTimer = setTimeout(() => {
            this.cursorTimer = null;
            mp.gui.cursor.show(true, true);
        }, CURSOR_SHOW_DELAY_MS);
    }
}

export const $browser = new Browser();