import SceneElement from "./sceneElement";

interface ObjectElementOptions {
    model: Hash | string,
    position: Vector3,
    rotation: Vector3
}

export default class ObjectElement extends SceneElement {
    private object: ObjectMp | null = null;

    constructor(
        public readonly options: ObjectElementOptions
    ) {
        super();
    }

    create() {
        const modelHash = typeof this.options.model === 'number' ? this.options.model : mp.game.joaat(this.options.model);
        this.object = mp.objects.new(modelHash, this.options.position, {
            dimension: mp.players.local.dimension,
            rotation: this.options.rotation
        });
    }

    destroy() {
        if (this.object && mp.objects.exists(this.object)) {
            this.object.destroy();
        }

        this.object = null;
    }

    isLoaded(): boolean {
        return !!this.object?.handle;
    }

    onLoad() {
    }
}