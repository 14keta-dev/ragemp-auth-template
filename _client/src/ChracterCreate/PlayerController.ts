export type PlayerControllerPosition = {
    position: Vector3;
    heading: number;
};

export class PlayerController<Spot extends string> {
    private readonly player = mp.players.local;

    constructor(private readonly spots: Record<Spot, PlayerControllerPosition>) {}

    moveTo(spot: Spot) {
        const target = this.spots[spot];
        if (!target) return;

        this.player.position = target.position;
        this.player.setHeading(target.heading);
    }
}