interface Player {
  id: string
  ladder_rank: number
}

export function calculateNewRanks(
  winnerId: string,
  loserId: string,
  winnerCurrentRank: number,
  loserCurrentRank: number,
  allPlayers: Player[]
) {
  if (winnerCurrentRank < loserCurrentRank) return null;

  const updates = [];
  updates.push({ id: winnerId, new_rank: loserCurrentRank });

  const affectedPlayers = allPlayers.filter(
    p => p.ladder_rank >= loserCurrentRank && p.ladder_rank < winnerCurrentRank && p.id !== winnerId
  );

  affectedPlayers.forEach(p => {
    updates.push({ id: p.id, new_rank: p.ladder_rank + 1 });
  });

  return updates;
}
