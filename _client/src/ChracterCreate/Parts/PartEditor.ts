import { CharacterGender } from "@/shared";

export abstract class PartEditor<T> {
    protected _data: T;
    protected gender = CharacterGender.Male;
    protected readonly player = mp.players.local;
    private readonly defaults: Record<CharacterGender, T>;

    get data(): T {
        return this._data;
    }

    constructor(defaultMale: T, defaultFemale: T) {
        this.defaults = {
            [CharacterGender.Male]: defaultMale,
            [CharacterGender.Female]: defaultFemale,
        };
        this._data = defaultMale;
    }

    update(data: Partial<T>, shouldApply = true) {
        const next = { ...this._data };

        for (const key of Object.keys(data) as (keyof T)[]) {
            if (key in (this._data as object)) {
                next[key] = data[key] as T[keyof T];
            }
        }

        this._data = next;
        if (shouldApply) this.apply();
    }

    reset() {
        this._data = this.defaults[this.gender];
        this.apply();
    }

    changeGender(gender: CharacterGender) {
        if (this.gender === gender) return;
        this.gender = gender;
        this.reset();
    }

    abstract apply(): void;
}