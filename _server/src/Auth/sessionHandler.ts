import { AuthSession } from "./session";

const sessions = new Map<number, AuthSession>();

function forget(session: AuthSession) {
    if (sessions.get(session.id) === session) sessions.delete(session.id);
}

export class AuthSessionHandler {
    static create(player: PlayerMp): AuthSession {
        const existing = sessions.get(player.id);
        if (existing?.player === player) return existing;

        existing?.dispose();

        const session = new AuthSession(player, { onEnd: forget });
        sessions.set(player.id, session);
        return session;
    }

    static get(player: PlayerMp): AuthSession | undefined {
        const session = sessions.get(player.id);
        return session?.player === player ? session : undefined;
    }

    static dispose(player: PlayerMp): void {
        AuthSessionHandler.get(player)?.dispose();
    }
}