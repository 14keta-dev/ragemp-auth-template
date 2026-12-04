import { HashRouter, Route, Routes } from "react-router";

import { Master } from "@/App";
import { AuthModule, AuthVerify } from "./modules/Auth";
import { CharacterCreate } from "./modules/CharacterCreate";
import { CharacterSelect } from "./modules/CharacterSelect";
import { SpawnSelectPage } from "./modules/SpawnSelect";

export const Routing = () => {
    return (
        <HashRouter>
            <Routes>
                <Route element={<Master />}>
                    <Route index element={null} />
                    <Route path="*" element={null} />
                    <Route path="/auth" element={<AuthModule />} />
                    <Route path="/auth/verify" element={<AuthVerify />} />
                    <Route path="/character-create" element={<CharacterCreate />} />
                    <Route path="/character-select" element={<CharacterSelect />} />
                    <Route path="/spawn-select" element={<SpawnSelectPage />} />
                </Route>
            </Routes>
        </HashRouter>
    );
};