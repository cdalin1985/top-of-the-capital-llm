'use server'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { calculateNewRanks } from '@/utils/league/ladder-logic'
import { notifyChallengeReceived, notifyChallengeAccepted, notifyMatchCompleted, notifyRankChanged } from './notifications'

export async function createChallenge(opponentId: string, discipline: string, raceTo: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Get challenger's name for the notification
  const { data: challenger } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user?.id)
    .single()

  const { data: match, error } = await supabase.from('matches').insert({
    challenger_id: user?.id,
    defender_id: opponentId,
    discipline,
    race_to: raceTo,
    status: 'challenged'
  }).select().single()

  if (error) throw error;

  // Send notification to the defender
  await notifyChallengeReceived(
    opponentId,
    challenger?.full_name || 'Someone',
    discipline,
    match.id
  )

  revalidatePath('/dashboard')
}

export async function finalizeMatch(matchId: string, venueId: string, scheduledTime: string) {
  const supabase = await createClient()

  // Get match details to notify the challenger
  const { data: match } = await supabase
    .from('matches')
    .select('challenger_id, defender_id')
    .eq('id', matchId)
    .single()

  const { error } = await supabase.from('matches').update({ venue_id: venueId, scheduled_time: scheduledTime, status: 'scheduled' }).eq('id', matchId)
  if (error) throw error;

  // Get defender's name and notify challenger
  if (match) {
    const { data: defender } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', match.defender_id)
      .single()

    await notifyChallengeAccepted(
      match.challenger_id,
      defender?.full_name || 'Your opponent',
      matchId
    )
  }

  revalidatePath('/dashboard')
}

export async function submitMatchResult(matchId: string, winnerId: string, challengerScore: number, defenderScore: number) {
  const supabase = await createClient()

  const { data: match } = await supabase.from('matches').select('*').eq('id', matchId).single()
  const { data: profiles } = await supabase.from('profiles').select('*').order('ladder_rank', { ascending: true })

  if (!match || !profiles) return;

  await supabase.from('matches').update({
    winner_id: winnerId,
    score_challenger: challengerScore,
    score_defender: defenderScore,
    status: 'completed'
  }).eq('id', matchId)

  const winner = profiles.find(p => p.id === winnerId)
  const loserId = match.challenger_id === winnerId ? match.defender_id : match.challenger_id
  const loser = profiles.find(p => p.id === loserId)

  if (winner && loser) {
    // Store old ranks before update
    const winnerOldRank = winner.ladder_rank
    const loserOldRank = loser.ladder_rank

    const updates = calculateNewRanks(winner.id, loser.id, winner.ladder_rank, loser.ladder_rank, profiles)
    if (updates) {
      for (const u of updates) {
        await supabase.from('profiles').update({ ladder_rank: u.new_rank }).eq('id', u.id)
      }

      // Notify about rank changes if they occurred
      const winnerUpdate = updates.find(u => u.id === winner.id)
      const loserUpdate = updates.find(u => u.id === loser.id)

      if (winnerUpdate && winnerUpdate.new_rank !== winnerOldRank) {
        await notifyRankChanged(winner.id, winnerOldRank, winnerUpdate.new_rank)
      }
      if (loserUpdate && loserUpdate.new_rank !== loserOldRank) {
        await notifyRankChanged(loser.id, loserOldRank, loserUpdate.new_rank)
      }
    }

    // Notify both players about match completion
    await notifyMatchCompleted(winner.id, loser.full_name, true, matchId)
    await notifyMatchCompleted(loser.id, winner.full_name, false, matchId)
  }

  revalidatePath('/dashboard')
}

export async function declineChallenge(matchId: string) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('matches')
    .update({ status: 'cancelled' })
    .eq('id', matchId)

  if (error) throw error

  revalidatePath('/dashboard')
}
