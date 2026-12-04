const holders = new Map<string, PlayerMp>();

export const OnlineAccounts = {
    claim(accountId: string, player: PlayerMp): PlayerMp | undefined {
        const previous = holders.get(accountId);
        holders.set(accountId, player);
        return previous && previous !== player && mp.players.exists(previous) ? previous : undefined;
    },
    release(player: PlayerMp): void {
        const accountId = player.accountId;
        if (accountId && holders.get(accountId) === player) holders.delete(accountId);
    },

    get(accountId: string): PlayerMp | undefined {
        const player = holders.get(accountId);
        return player && mp.players.exists(player) ? player : undefined;
    },
};