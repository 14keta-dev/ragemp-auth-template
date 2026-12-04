export const CharacterEditorClientEvents = {
    Init: "characterEditor::init",
    Finish: "characterEditor::finish",
} as const;

export const CharacterEditorServerEvents = {
    Save: "characterEditor:save",
} as const;

export const CharacterSelectClientEvents = {
    Init: "characterSelect::init",
    Close: "characterSelect::close",
} as const;

export const CharacterSelectServerEvents = {
    Play: "characterSelect::play",
    Create: "characterSelect::create",
} as const;