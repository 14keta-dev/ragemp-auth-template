import {
    CreateCharApiEventNames,
    type CharacterDataType,
    type CharacterGender,
    type CreateCharApiSave,
    type CreateCharApiUpdateCategory,
    type CreateCharApiUpdateData,
    type CreateCharApiUpdateGender,
} from "@shared";
import rpc from "rage-rpc";

const callClient = (event: string, payload: unknown) => {
    try {
        rpc.callClient(event, payload).catch(() => { });
    } catch {
        // not running inside the game (browser dev): nothing to update
    }
};

export const callUpdateData = (type: CharacterDataType, dataObj: unknown) => {
    const data: CreateCharApiUpdateData = { data: dataObj as any, type };
    callClient(CreateCharApiEventNames.UpdateData, data);
};

export const callUpdateGender = (gender: CharacterGender) => {
    const data: CreateCharApiUpdateGender = { gender };
    callClient(CreateCharApiEventNames.UpdateGender, data);
};

export const callUpdateCategory = (categoryId: CharacterDataType) => {
    const data: CreateCharApiUpdateCategory = { categoryId };
    callClient(CreateCharApiEventNames.UpdateCategory, data);
};

export const callSave = (data: CreateCharApiSave) => {
    callClient(CreateCharApiEventNames.Save, data);
};