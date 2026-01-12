'use server'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { validateChallengeById, getLeagueSettings } from '@/utils/league/challenge-rules'
import {
  notifyChallengeReceived,
  notifyChallengeAccepted,
  notifyMatchCompleted,
  notifyRankChanged,
  createNotification
} from './notifications'
import { MatchResult } from '@/types/database'

export async function createChallenge(opponentId: string, discipline: string, raceTo: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Not authenticated')

  // Server-side validation of challenge rules
  const validation = await validateChallengeById(user.id, opponentId)
  if (!validation.allowed) {
    throw new Error(validation.reason || 'Challenge not allowed')
  }

  // Get league settings for expiry calculation
  const settings = await getLeagueSettings()
  const expiryDays = settings?.challenge_expiry_days ?? 14

  // Calculate expiration date
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + expiryDays)

  // Get challenger's name for the notification
  const { data: challenger } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  const { data: match, error } = await supabase.from('matches').insert({
    challenger_id: user.id,
    defender_id: opponentId,
    discipline,
    race_to: raceTo,
    status: 'challenged',
    expires_at: expiresAt.toISOString()
  }).select().single()

  if (error) throw error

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

  // Clear expiration since match is now scheduled
  const { error } = await supabase.from('matches').update({
    venue_id: venueId,
    scheduled_time: scheduledTime,
    status: 'scheduled',
    expires_at: null
  }).eq('id', matchId)

  if (error) throw error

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

export async function submitMatchResult(
  matchId: string,
  winnerId: string,
  challengerScore: number,
  defenderScore: number
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Not authenticated')

  const { data: match } = await supabase.from('matches').select('*').eq('id', matchId).single()

  if (!match) throw new Error('Match not found')

  // Determine if current user is challenger or defender
  const isChallenger = user.id === match.challenger_id
  const isDefender = user.id === match.defender_id

  if (!isChallenger && !isDefender) {
    throw new Error('You are not a participant in this match')
  }

  const myResult: MatchResult = {
    winner_id: winnerId,
    score_challenger: challengerScore,
    score_defender: defenderScore
  }

  // Check if other player has already submitted
  const otherResult = isChallenger ? match.defender_result : match.challenger_result

  if (!otherResult) {
    // First submission - store result and set to pending verification
    const updateField = isChallenger ? 'challenger_result' : 'defender_result'
    await supabase.from('matches').update({
      [updateField]: myResult,
      status: 'pending_verification'
    }).eq('id', matchId)

    revalidatePath('/dashboard')
    return { status: 'pending', message: 'Waiting for opponent to confirm result' }
  }

  // Second submission - check if results match
  const otherResultData = otherResult as MatchResult
  const resultsMatch =
    otherResultData.winner_id === myResult.winner_id &&
    otherResultData.score_challenger === myResult.score_challenger &&
    otherResultData.score_defender === myResult.score_defender

  if (resultsMatch) {
    // Results match - complete the match
    await completeMatch(matchId, winnerId, challengerScore, defenderScore)
    return { status: 'completed', message: 'Match result confirmed' }
  } else {
    // Results don't match - mark as disputed
    const updateField = isChallenger ? 'challenger_result' : 'defender_result'
    await supabase.from('matches').update({
      [updateField]: myResult,
      status: 'disputed'
    }).eq('id', matchId)

    // Notify admins about the dispute
    const { data: admins } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'admin')

    if (admins) {
      for (const admin of admins) {
        await createNotification({
          userId: admin.id,
          type: 'dispute_created',
          title: 'Match Dispute',
          body: 'Players submitted conflicting match results',
          data: { matchId }
        })
      }
    }

    revalidatePath('/dashboard')
    return { status: 'disputed', message: 'Results conflict - sent to admin for review' }
  }
}

async function completeMatch(
  matchId: string,
  winnerId: string,
  challengerScore: number,
  defenderScore: number
) {
  const supabase = await createClient()

  // 1. Fetch current match & profile state BEFORE update
  const { data: match } = await supabase.from('matches').select('*').eq('id', matchId).single()
  
  if (!match) return

  const loserId = match.challenger_id === winnerId ? match.defender_id : match.challenger_id
  
  // Get participants' names and current ranks
  const { data: participants } = await supabase
    .from('profiles')
    .select('id, full_name, ladder_rank')
    .in('id', [winnerId, loserId])

  const winnerProfile = participants?.find(p => p.id === winnerId)
  const loserProfile = participants?.find(p => p.id === loserId)
  
  const winnerOldRank = winnerProfile?.ladder_rank
  const loserOldRank = loserProfile?.ladder_rank

  // 2. Update Match - THIS TRIGGERS THE DB LADDER LOGIC
  const { error } = await supabase.from('matches').update({
    winner_id: winnerId,
    score_challenger: challengerScore,
    score_defender: defenderScore,
    status: 'completed'
  }).eq('id', matchId)

  if (error) {
    console.error('Error completing match:', error)
    return
  }

  // 3. Fetch NEW ranks to see if they changed
  const { data: updatedParticipants } = await supabase
    .from('profiles')
    .select('id, ladder_rank')
    .in('id', [winnerId, loserId])

  const winnerNewRank = updatedParticipants?.find(p => p.id === winnerId)?.ladder_rank
  const loserNewRank = updatedParticipants?.find(p => p.id === loserId)?.ladder_rank

  // 4. Send Notifications
  if (winnerProfile && loserProfile) {
    await notifyMatchCompleted(winnerId, loserProfile.full_name, true, matchId)
    await notifyMatchCompleted(loserId, winnerProfile.full_name, false, matchId)
  }

  // Notify rank changes if they happened
  if (winnerOldRank && winnerNewRank && winnerNewRank !== winnerOldRank) {
    await notifyRankChanged(winnerId, winnerOldRank, winnerNewRank)
  }
  if (loserOldRank && loserNewRank && loserNewRank !== loserOldRank) {
    await notifyRankChanged(loserId, loserOldRank, loserNewRank)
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

// Process expired challenges (To be called by Cron/API)
export async function processExpiredChallenges() {
  const supabase = await createClient()

  // Find expired challenges
  const { data: expiredMatches } = await supabase
    .from('matches')
    .select('*, challenger:profiles!matches_challenger_id_fkey(id, full_name, ladder_rank), defender:profiles!matches_defender_id_fkey(id, full_name, ladder_rank)')
    .eq('status', 'challenged')
    .lt('expires_at', new Date().toISOString())

  if (!expiredMatches || expiredMatches.length === 0) return { processed: 0 }

  for (const match of expiredMatches) {
    // Forfeit: defender loses, challenger wins
    const winnerId = match.challenger_id
    const loserId = match.defender_id

    // Capture old ranks for notification
    const winnerOldRank = match.challenger.ladder_rank
    
    // Update match - DB Trigger handles ranking
    await supabase.from('matches').update({
      winner_id: winnerId,
      status: 'completed',
      is_forfeit: true
    }).eq('id', match.id)

    // Check for rank change
    const { data: winnerNewProfile } = await supabase
      .from('profiles')
      .select('ladder_rank')
      .eq('id', winnerId)
      .single()
    
    const winnerNewRank = winnerNewProfile?.ladder_rank

    // Notify about rank change
    if (winnerOldRank && winnerNewRank && winnerNewRank !== winnerOldRank) {
      await notifyRankChanged(winnerId, winnerOldRank, winnerNewRank)
    }

    // Notify about forfeit
    await createNotification({
      userId: winnerId,
      type: 'challenge_expired',
      title: 'Challenge Won by Forfeit',
      body: `${match.defender.full_name} didn't respond to your challenge in time`,
      data: { matchId: match.id }
    })

    await createNotification({
      userId: loserId,
      type: 'challenge_expired',
      title: 'Challenge Forfeited',
      body: `You didn't respond to ${match.challenger.full_name}'s challenge in time`,
      data: { matchId: match.id }
    })
  }

  revalidatePath('/dashboard')
  return { processed: expiredMatches.length }
}