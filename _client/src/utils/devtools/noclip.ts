const KEY = {
    TOGGLE: 0x71, // F2
    UP: 0x45,     // E
    DOWN: 0x51,   // Q
    SHIFT: 0x10,
    CTRL: 0x11,
};

const FOV = 45;
const LOOK_SENS = 5;
const SIDE_SPEED = 0.5;     
const VERTICAL_SPEED = 0.5; 

export class NoClip {
    static readonly instance = new NoClip();

    private camera: CameraMp | null = null;

    private constructor() {
        mp.keys.bind(KEY.TOGGLE, true, this.toggle);
        mp.events.add("render", this.onRender);
    }

    private toggle = () => {
        if (this.camera) this.stop();
        else this.start();
    };

    private start() {
        const player = mp.players.local;
        const { x, y, z } = player.position;
        const rot = mp.game.cam.getGameplayRot(2);

        this.camera = mp.cameras.new("default", new mp.Vector3(x, y, z), new mp.Vector3(rot.x, rot.y, rot.z), FOV);
        this.camera.setActive(true);
        mp.game.cam.renderScriptCams(true, false, 0, true, false);

        this.setPlayerHidden(true);
    }

    private stop() {
        if (!this.camera) return;

        const player = mp.players.local;
        player.position = this.camera.getCoord();
        player.setHeading(this.camera.getRot(2).z);

        this.camera.destroy(true);
        this.camera = null;
        mp.game.cam.renderScriptCams(false, false, 0, true, false);

        this.setPlayerHidden(false);
    }

    private setPlayerHidden(hidden: boolean) {
        const player = mp.players.local;
        player.freezePosition(hidden);
        player.setInvincible(hidden);
        player.setVisible(!hidden, false);
        player.setCollision(!hidden, false);
        mp.game.ui.displayRadar(!hidden);
    }

    private onRender = () => {
        const camera = this.camera;
        if (!camera || mp.gui.cursor.visible) return;

        const axis = (control: number) => mp.game.controls.getDisabledControlNormal(0, control);
        const lookX = axis(220);
        const lookY = axis(221);
        const moveX = axis(218);
        const moveY = axis(219); 

        const speed = mp.keys.isDown(KEY.SHIFT) ? 3 : mp.keys.isDown(KEY.CTRL) ? 0.5 : 1;
        const vertical = (Number(mp.keys.isDown(KEY.UP)) - Number(mp.keys.isDown(KEY.DOWN))) * VERTICAL_SPEED;

        const pos = camera.getCoord();
        const rot = camera.getRot(2);
        const forward = camera.getDirection();

        const length = Math.hypot(forward.x, forward.y) || 1;
        const rightX = forward.y / length;
        const rightY = -forward.x / length;
        const side = moveX * SIDE_SPEED;

        const next = new mp.Vector3(
            pos.x + (-forward.x * moveY + rightX * side) * speed,
            pos.y + (-forward.y * moveY + rightY * side) * speed,
            pos.z + (-forward.z * moveY + vertical) * speed,
        );

        camera.setCoord(next.x, next.y, next.z);

        const pitch = Math.max(-89, Math.min(89, rot.x - lookY * LOOK_SENS));
        camera.setRot(pitch, 0, rot.z - lookX * LOOK_SENS, 2);

        mp.players.local.position = new mp.Vector3(next.x + 1, next.y + 1, next.z + 1);
        mp.players.local.setHeading(rot.z);
    };
}