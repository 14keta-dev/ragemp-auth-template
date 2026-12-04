export const KEY = {
    // camera
    FREECAM: 0x75,        // F6   toggle free camera
    SET_FROM: 0x31,       // 1    camera "from" pose
    SET_TO: 0x32,         // 2    camera "to" pose
    SAVE_SHOT: 0x33,      // 3    save camera shot (from + to + duration)
    REC_TOGGLE: 0x34,     // 4    start/stop recording a take
    TAKE_PLAY: 0x35,      // 5    play recorded take
    TAKE_SAVE: 0x36,      // 6    save take as shots
    ROLL_MINUS: 0xBC,     // ,    camera roll -
    ROLL_PLUS: 0xBE,      // .    camera roll +
    ROLL_RESET: 0xBF,     // /    camera roll = 0

    // flying
    W: 0x57, A: 0x41, S: 0x53, D: 0x44, Q: 0x51, E: 0x45,
    SHIFT: 0x10, CTRL: 0x11,

    // active ped / object
    SNAP: 0x46,           // F    snap to crosshair
    COMMIT: 0x58,         // X    save
    CANCEL: 0x5A,         // Z    discard
    STEP_UP: 0xBB,        // =    double move step
    STEP_DOWN: 0xBD,      // -    halve move step
    LEFT: 0x25, UP: 0x26, RIGHT: 0x27, DOWN: 0x28,
    ITEM_UP: 0x52,        // R
    ITEM_DOWN: 0x56,      // V
    YAW_PLUS: 0x4A,       // J
    YAW_MINUS: 0x4C,      // L
    PITCH_PLUS: 0x49,     // I
    PITCH_MINUS: 0x4B,    // K
    ROLL_OBJ_PLUS: 0x4F,  // O
    ROLL_OBJ_MINUS: 0x55, // U
};

export const CAM_SPEED = 4;               // m/s
export const LOOK_SENS = 5;               // mouse look
export const CAM_FOV = 50;
export const PED_Z_OFFSET = 1.0;

export const DEFAULT_SHOT_MS = 30000;
export const NUDGE_INTERVAL_MS = 50;
export const REC_INTERVAL_MS = 50;       
