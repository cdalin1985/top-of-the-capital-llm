'use server'

import { createClient } from '@/utils/supabase/server'
import { Profile, LeagueSettings } from '@/types/database'

interface ChallengeValidation {
  allowed: boolean
  reason?: string
}

export async function getLeagueSettings(): Promise<LeagueSettings | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('league_settings')
    .select('*')
    .single()
  return data
}

export async function canChallenge(
  challenger: Profile,
  defender: Profile,
  settings?: LeagueSettings | null
): Promise<ChallengeValidation> {
  // Can't challenge yourself
  if (challenger.id === defender.id) {
    return { allowed: false, reason: "You can't challenge yourself" }
  }

  // Both must have a ladder rank
  if (challenger.ladder_rank === null) {
    return { allowed: false, reason: "You don't have a ladder rank yet" }
  }
  if (defender.ladder_rank === null) {
    return { allowed: false, reason: "This player doesn't have a ladder rank yet" }
  }

  // #1 ranked player can challenge anyone
  if (challenger.ladder_rank === 1) {
    return { allowed: true }
  }

  // Get settings if not provided
  const leagueSettings = settings ?? await getLeagueSettings()
  const challengeRange = leagueSettings?.challenge_range ?? 5

  // Check rank difference
  const rankDifference = Math.abs(challenger.ladder_rank - defender.ladder_rank)
  if (rankDifference > challengeRange) {
    return {
      allowed: false,
      reason: `You can only challenge players within ${challengeRange} ranks of your position`
    }
  }

  return { allowed: true }
}

export async function validateChallengeById(
  challengerId: string,
  defenderId: string
): Promise<ChallengeValidation> {
  const supabase = await createClient()

  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .in('id', [challengerId, defenderId])

  if (!profiles || profiles.length !== 2) {
    return { allowed: false, reason: 'Could not find player profiles' }
  }

  const challenger = profiles.find(p => p.id === challengerId)
  const defender = profiles.find(p => p.id === defenderId)

  if (!challenger || !defender) {
    return { allowed: false, reason: 'Could not find player profiles' }
  }

  return canChallenge(challenger, defender)
}
