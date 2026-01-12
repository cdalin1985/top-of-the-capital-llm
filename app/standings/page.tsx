import { createClient } from '@/utils/supabase/server'
import StandingsClient from '@/components/StandingsClient'

export default async function StandingsPage() {
  const supabase = await createClient()

  // Fetch standings and recent matches for streak calculation
  const [standingsRes, matchesRes] = await Promise.all([
    supabase.from('league_standings').select('*'),
    supabase.from('matches')
      .select('challenger_id, defender_id, winner_id, updated_at')
      .eq('status', 'completed')
      .order('updated_at', { ascending: false })
      .limit(200) // Get enough matches to calculate streaks
  ])

  const standings = standingsRes.data || []
  const matches = matchesRes.data || []

  // Calculate current streak for each player
  const streaks: Record<string, number> = {}

  for (const player of standings) {
    // Get this player's matches in order (most recent first)
    const playerMatches = matches.filter(
      m => m.challenger_id === player.id || m.defender_id === player.id
    )

    if (playerMatches.length === 0) {
      streaks[player.id] = 0
      continue
    }

    // Calculate streak from most recent matches
    let streak = 0
    let streakType: 'win' | 'loss' | null = null

    for (const match of playerMatches) {
      const isWin = match.winner_id === player.id

      if (streakType === null) {
        // First match determines streak type
        streakType = isWin ? 'win' : 'loss'
        streak = isWin ? 1 : -1
      } else if (streakType === 'win' && isWin) {
        streak++
      } else if (streakType === 'loss' && !isWin) {
        streak--
      } else {
        // Streak broken
        break
      }
    }

    streaks[player.id] = streak
  }

  return (
    <StandingsClient
      standings={standings}
      streaks={streaks}
    />
  )
}
