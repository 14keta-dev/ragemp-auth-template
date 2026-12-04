export type CameraPoint = {
    position: Vector3;
    rotation: Vector3;
};

export function createCamera(name: string, position: Vector3, rotation: Vector3): CameraMp {
    const camera = mp.cameras.new(name);
    camera.setCoord(position.x, position.y, position.z);
    camera.setRot(rotation.x, rotation.y, rotation.z, 2);
    return camera;
}

export function destroyCamera(camera: CameraMp | null) {
    if (camera && mp.cameras.exists(camera)) {
        camera.setActive(false);
        camera.destroy(true);
    }
}

export function clearTimer(timer: ReturnType<typeof setTimeout> | null): null {
    if (timer !== null) clearTimeout(timer);
    return null;
}