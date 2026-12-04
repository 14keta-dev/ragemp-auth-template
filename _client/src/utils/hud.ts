export function setHudVisible(visible: boolean) {
    mp.game.ui.displayRadar(visible);
    mp.gui.chat.show(visible);
    mp.nametags.enabled = visible;
}