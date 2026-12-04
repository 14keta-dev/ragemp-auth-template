import SceneElement from "./sceneElement";

interface VehicleElementOptions {
    position: Vector3,
    heading: number,
    model: string,
    color1: RGB,
    color2: RGB
}

export default class VehicleElement extends SceneElement {
    private options: VehicleElementOptions;
    private vehicle: VehicleMp | null = null;

    constructor(options: VehicleElementOptions) {
        super();

        this.options = options;
    }

    destroy() {
        if (this.vehicle && mp.vehicles.exists(this.vehicle)) {
            this.vehicle.destroy();
        }

        this.vehicle = null;
    }

    create() {
        this.vehicle = mp.vehicles.new(mp.game.joaat(this.options.model), this.options.position, {
            alpha: 255,
            color: [this.options.color1, this.options.color2],
            dimension: mp.players.local.remoteId + 1,
            heading: this.options.heading,
            numberPlate: 'LSJ'
        });
    }

    isLoaded(): boolean {
        return !!this.vehicle && mp.vehicles.exists(this.vehicle) && !!this.vehicle.handle;
    }

    onLoad() { }
}