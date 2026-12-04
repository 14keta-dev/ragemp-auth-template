import { CharacterData, CharacterDataType, CharacterGender, DefaultCharacterType } from "@/shared";
import { $browser } from "@/utils";
import { CameraController, CameraPosition } from "./CameraController";
import { PedSpot, charCreatorConfig as config } from "./config";
import { createParts, PartMap } from "./Parts";
import type { PartEditor } from "./Parts/PartEditor";
import { PlayerController } from "./PlayerController";


type RigKey = "wide" | "close" | "clothes";
type Rig = { cameras: () => CameraPosition[]; pedSpot: PedSpot };

const RIGS: Record<RigKey, Rig> = {
    wide: { cameras: () => config.dnaCameraPositions, pedSpot: "dna" },
    close: { cameras: () => config.closeCameraPositions, pedSpot: "dna" },
    clothes: { cameras: () => config.clothesCameraPositions, pedSpot: "clothes" },
};

const CATEGORY_RIG: Record<CharacterDataType, RigKey> = {
    [CharacterDataType.Dna]: "wide",
    [CharacterDataType.Face]: "close",
    [CharacterDataType.Body]: "close", // skin
    [CharacterDataType.Hair]: "close",
    [CharacterDataType.Clothes]: "clothes",
};

const FREEMODE_MODEL = {
    [CharacterGender.Male]: "mp_m_freemode_01",
    [CharacterGender.Female]: "mp_f_freemode_01",
} as const;

export class CharacterEditorService {
    private readonly player = mp.players.local;
    private readonly parts: PartMap;
    private readonly partList: PartEditor<any>[];

    private gender = CharacterGender.Male;
    private category = CharacterDataType.Dna;
    private rig: RigKey = CATEGORY_RIG[CharacterDataType.Dna];

    private cameras: CameraController | null = null;
    private ped: PlayerController<PedSpot> | null = null;
    private modelTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(defaults: DefaultCharacterType) {
        this.parts = createParts(defaults);
        this.partList = Object.values(this.parts);
    }

    init() {
        const cameras = new CameraController(config.cameraTimings);
        const ped = new PlayerController(config.pedSpots);
        this.cameras = cameras;
        this.ped = ped;

        const rig = RIGS[this.rig];
        cameras.setCameras(rig.cameras());
        cameras.init();
        ped.moveTo(rig.pedSpot);

        if (this.applyModel()) this.applyAllAfterModelChange();
        else this.applyAll();

        $browser.enableCursor(true);
        void $browser.navigateTo({ to: "/character-create" });
    }

    changeCategory(categoryId: CharacterDataType) {
        if (!this.cameras || !this.ped) return;

        if (categoryId === this.category) return;
        this.category = categoryId;

        const nextKey = CATEGORY_RIG[categoryId];
        if (!nextKey || nextKey === this.rig) return;

        const previous = RIGS[this.rig];
        const next = RIGS[nextKey];
        this.rig = nextKey;

        const samePedSpot = previous.pedSpot === next.pedSpot;
        if (!samePedSpot) this.ped.moveTo(next.pedSpot);

        this.cameras.setCameras(next.cameras(), samePedSpot);
    }

    setGender(gender: CharacterGender) {
        const genderChanged = gender !== this.gender;
        this.gender = gender;

        const modelChanged = this.applyModel();
        if (!genderChanged && !modelChanged) return;

        if (genderChanged) this.partList.forEach((part) => part.changeGender(gender));

        this.applyAllAfterModelChange();
    }

    update(type: CharacterDataType, data: Record<string, unknown>) {
        const part = this.parts[type] as PartEditor<any> | undefined;

        part?.update(data, this.modelTimer === null);
    }

    applyAll() {
        this.partList.forEach((part) => part.apply());
    }

    save(firstName: string, lastName: string, age: number) {
        const data = {} as Record<CharacterDataType, unknown>;
        for (const type of Object.keys(this.parts).map(Number) as CharacterDataType[]) {
            data[type] = this.parts[type].data;
        }

        mp.events.callRemote(
            "characterEditor:save",
            firstName,
            lastName,
            this.gender,
            JSON.stringify(data as CharacterData),
            age,
        );
    }

    destroy() {
        this.clearModelTimer();
        this.cameras?.destroy();
        this.cameras = null;
        this.ped = null;
    }

    private applyModel(): boolean {
        const hash = mp.game.joaat(FREEMODE_MODEL[this.gender]);
        if (this.player.model === hash) return false;

        this.player.model = hash;
        return true;
    }

    private applyAllAfterModelChange() {
        this.clearModelTimer();
        this.modelTimer = setTimeout(() => {
            this.modelTimer = null;
            this.applyAll();
        }, config.modelSettleMs);
    }

    private clearModelTimer() {
        if (this.modelTimer === null) return;
        clearTimeout(this.modelTimer);
        this.modelTimer = null;
    }
}