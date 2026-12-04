import { CharacterData, CharacterGender } from "@/shared";
import SceneElement from "./sceneElement";
import { applyCharacterData } from "../applyCharacterData";

interface PedElementOptions {
    position: Vector3,
    rotation: Vector3,
    scenarioName?: string,
    animation?: {
        dict: string,
        name: string
    },
    model: string,
    charData?: CharacterData
    gender?: CharacterGender,
}

export default class PedElement extends SceneElement {
    public options: PedElementOptions;
    public ped: PedMp | null = null;

    constructor(options: PedElementOptions) {
        super();

        this.options = options;
    }

    create(dimension: number) {
        const modelHash = mp.game.joaat(this.options.model);

        this.ped = mp.peds.new(
            modelHash,
            this.options.position,
            this.options.rotation.z,
            dimension
        );
    }

    async onLoad() {
        const ped = this.ped;
        if (!ped || !mp.peds.exists(ped)) {
            return;
        }

        const { position, rotation } = this.options;
        ped.position = position;
        ped.setHeading(rotation.z);
        ped.freezePosition(true);
        ped.setVisible(true, false);
        ped.setAlpha(255, false);
        ped.setCanRagdoll(false);

        await mp.game.waitAsync(100);
        if (!mp.peds.exists(ped)) {
            mp.console.logWarning("[ped] ped no longer exists after the wait");
            return;
        }

        if (this.options.charData) {
            try {
                applyCharacterData(
                    ped,
                    this.options.charData,
                    this.options.gender ?? CharacterGender.Male,
                );
            } catch (e) {
                mp.console.logError(`[ped] applyCharacterData failed: ${e}`);
            }
        }

        if (this.options.animation) {
            const { dict, name } = this.options.animation;

            mp.game.streaming.requestAnimDict(dict);
            while (!mp.game.streaming.hasAnimDictLoaded(dict)) {
                mp.game.streaming.requestAnimDict(dict);
                await mp.game.waitAsync(10);

                if (!mp.peds.exists(ped)) {
                    return;
                }
            }

            if (!mp.peds.exists(ped)) {
                return;
            }

            ped.taskPlayAnim(dict, name, 8.0, 1.0, -1, 1, 1.0, false, false, false);
        }

        if (this.options.scenarioName) {
            // @ts-ignore
            ped.taskStartScenarioInPlace(this.options.scenarioName, -1, true);
        }
    }

    destroy() {
        if (this.ped && mp.peds.exists(this.ped)) {
            this.ped.destroy();
        }

        this.ped = null;
    }

    isLoaded(): boolean {
        return !!this.ped && mp.peds.exists(this.ped) && !!this.ped.handle;
    }
}