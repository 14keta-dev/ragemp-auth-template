export default interface ISceneCamera {
    start(interpCamera?: CameraMp): void | Promise<void>;

    stop(): void;

    getActiveCamera(): CameraMp | null;
}