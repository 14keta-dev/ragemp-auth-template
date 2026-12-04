import { registerAuthCefBridge } from "./bridge";
import { registerAuthServerEvents } from "./events";

registerAuthServerEvents();
registerAuthCefBridge();