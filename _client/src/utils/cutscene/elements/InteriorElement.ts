import SceneElement from "./sceneElement";

export default class InteriorElement extends SceneElement {
    private interiorId = 0;

    constructor(
        private readonly ipl: string,
        private readonly position: Vector3,
        private readonly pinHash: string
    ) {
        super();
    }

    create(_dimension: number) {
        mp.game.streaming.requestIpl(this.ipl);
        this.resolveInterior();
    }

    isLoaded(): boolean {
        if (!this.interiorId) {
            this.resolveInterior();
            return false;
        }

        return mp.game.interior.isReady(this.interiorId);
    }

    onLoad() { }

    destroy() {
        if (this.interiorId) {
            mp.game.interior.unpin(this.interiorId);
            this.interiorId = 0;
        }

        mp.game.streaming.removeIpl(this.ipl);
    }

    private resolveInterior() {
        const id = mp.game.interior.getInteriorAtCoords(this.position.x, this.position.y, this.position.z);
        if (!id) {
            return;
        }

        this.interiorId = id;
        mp.game.invoke(this.pinHash, id); 
    }
}