export class Pos {
    static readonly instance = new Pos();

    private constructor() {
        mp.keys.bind(0x74, true, this.onClick); // F5
    }

    private onClick = () => {
        mp.events.callRemote("pos:log");
    };
}