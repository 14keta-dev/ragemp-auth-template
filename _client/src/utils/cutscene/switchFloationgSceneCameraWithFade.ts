import SwitchFloatingSceneCamera, { TransactionCamera } from "./switchFloatingSceneCamera";
import { clearTimer } from "./utils";

export default class SwitchFloatingSceneCameraWithFade extends SwitchFloatingSceneCamera {
    private fadeTimeout: ReturnType<typeof setTimeout> | null = null;

    constructor(
        transaction: TransactionCamera,
        private readonly fadeInTime = 1000,
        private readonly fadeOutTime = 0,
        loop = true,
    ) {
        super(transaction, loop);
    }

    stop(): void {
        this.fadeTimeout = clearTimer(this.fadeTimeout);
        super.stop();
    }

    protected beforeTransition() {
        mp.game.cam.doScreenFadeOut(this.fadeOutTime);

        this.fadeTimeout = clearTimer(this.fadeTimeout);
        this.fadeTimeout = setTimeout(() => {
            this.fadeTimeout = null;
            mp.game.cam.doScreenFadeIn(this.fadeInTime);
        }, this.fadeOutTime);
    }
}