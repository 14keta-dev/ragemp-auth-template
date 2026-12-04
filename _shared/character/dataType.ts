export enum CharacterDataType { Dna, Hair, Face, Body, Clothes }

export enum CharacterDataKeys {
    shapeFirstId = 'shapeFirstId', shapeSecondId = 'shapeSecondId',
    skinFirstId = 'skinFirstId', skinSecondId = 'skinSecondId',
    shapeMix = 'shapeMix', skinMix = 'skinMix',
    hairStyle = 'hairStyle', hairColor = 'hairColor',
    browsStyle = 'browsStyle', browsColor = 'browsColor',
    facialHair = 'facialHair', facialColor = 'facialColor',
    noseWidth = 'noseWidth', noseHeight = 'noseHeight', noseLength = 'noseLength',
    noseBridge = 'noseBridge', noseTip = 'noseTip', noseBridgeShift = 'noseBridgeShift',
    browHeight = 'browHeight', browWidth = 'browWidth',
    jawWidth = 'jawWidth', jawHeight = 'jawHeight',
    chinLength = 'chinLength', chinPosition = 'chinPosition', chinWidth = 'chinWidth', chinShape = 'chinShape',
    lips = 'lips', cheeksWidth = 'cheeksWidth',
    cheekboneHeight = 'cheekboneHeight', cheekboneWidth = 'cheekboneWidth', eyes = 'eyes',
    ageing = 'ageing', blemishes = 'blemishes', bodyBlemishes = 'bodyBlemishes',
    sunDamage = 'sunDamage', moles = 'moles',
    topData = 'topData', legs = 'legs', shoes = 'shoes',
}

export const DNA_KEYS = ['shapeFirstId', 'shapeSecondId', 'skinFirstId', 'skinSecondId', 'shapeMix', 'skinMix'] as const;

export const HAIR_KEYS = ['hairStyle', 'hairColor', 'browsStyle', 'browsColor', 'facialHair', 'facialColor'] as const;

export const FACE_KEYS = [
    'noseWidth', 'noseHeight', 'noseLength', 'noseBridge', 'noseTip', 'noseBridgeShift',
    'browHeight', 'browWidth', 'jawWidth', 'jawHeight',
    'chinLength', 'chinPosition', 'chinWidth', 'chinShape',
    'lips', 'cheeksWidth', 'cheekboneHeight', 'cheekboneWidth', 'eyes',
] as const;


export const OVERLAY_KEYS = ['ageing', 'blemishes', 'bodyBlemishes', 'sunDamage', 'moles'] as const;

export type CharacterData = {
    [CharacterDataType.Dna]: Record<typeof DNA_KEYS[number], number>
    [CharacterDataType.Hair]: Record<typeof HAIR_KEYS[number], number>
    [CharacterDataType.Face]: Record<typeof FACE_KEYS[number], number>
    [CharacterDataType.Body]: Record<typeof OVERLAY_KEYS[number], { value: number; saturation: number }>
    [CharacterDataType.Clothes]: {
        [CharacterDataKeys.topData]: { top: number; torso: number } 
        [CharacterDataKeys.legs]: number
        [CharacterDataKeys.shoes]: number
    }
}