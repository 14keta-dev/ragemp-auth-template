
import { registerCommands } from "./commands";
import { registerKeys } from "./keys";
import { registerRenderLoop } from "./render";

registerRenderLoop();
registerKeys();
registerCommands();

