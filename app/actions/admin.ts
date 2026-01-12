'use server'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { createNotification, notifyRankChanged } from './notifications'

// Helper to check if current user is admin
async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Not authenticated')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    throw new Error('Admin access required')
  }

  return { supabase, userId: user.id }
}

// ==================== PLAYER MANAGEMENT ====================

export async function createPlayer(
  email: string,
  fullName: string,
  fargoRating: number = 400,
  ladderRank?: number
) {
  const { supabase } = await requireAdmin()

  // Get the service role client for admin operations
  // Note: This requires the SUPABASE_SERVICE_ROLE_KEY
  const serviceUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  const { createClient: createAdminClient } = await import('@supabase/supabase-js')
  const adminClient = createAdminClient(serviceUrl, serviceKey)

  // If no ladder rank provided, put at end of ladder
  if (!ladderRank) {
    const { data: lastPlayer } = await supabase
      .from('profiles')
      .select('ladder_rank')
      .order('ladder_rank', { ascending: false, nullsFirst: false })
      .limit(1)
      .single()

    ladderRank = (lastPlayer?.ladder_rank ?? 0) + 1
  }

  // Create auth user
  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password: 'ChangeMe123!',
    email_confirm: true,
    user_metadata: { full_name: fullName }
  })

  if (authError) throw authError

  // Update profile with additional data
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      full_name: fullName,
      fargo_rating: fargoRating,
      ladder_rank: ladderRank
    })
    .eq('id', authData.user.id)

  if (profileError) throw profileError

  revalidatePath('/admin')
  revalidatePath('/dashboard')
  revalidatePath('/standings')

  return { success: true, userId: authData.user.id }
}

export async function updatePlayer(
  playerId: string,
  updates: {
    full_name?: string
    fargo_rating?: number
    role?: 'player' | 'admin'
  }
) {
  const { supabase } = await requireAdmin()

  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', playerId)

  if (error) throw error

  revalidatePath('/admin')
  revalidatePath('/dashboard')
  revalidatePath('/standings')

  return { success: true }
}

export async function removePlayer(playerId: string) {
  const { supabase } = await requireAdmin()

  // Get player's current rank
  const { data: player } = await supabase
    .from('profiles')
    .select('ladder_rank')
    .eq('id', playerId)
    .single()

  if (!player) throw new Error('Player not found')

  // Check for active matches (challenged, scheduled, or pending_verification)
  const { data: activeMatches } = await supabase
    .from('matches')
    .select('id, status')
    .or(`challenger_id.eq.${playerId},defender_id.eq.${playerId}`)
    .in('status', ['challenged', 'scheduled', 'pending_verification', 'disputed'])

  if (activeMatches && activeMatches.length > 0) {
    throw new Error(`Cannot remove player with ${activeMatches.length} active match(es). Please resolve or cancel them first.`)
  }

  // Remove player from ladder atomically (handles rank shifting)
  const { error } = await supabase.rpc('remove_player_from_ladder', {
    target_player_id: playerId
  })

  if (error) throw error

  revalidatePath('/admin')
  revalidatePath('/dashboard')
  revalidatePath('/standings')

  return { success: true }
}

export async function adjustRanking(playerId: string, newRank: number) {
  const { supabase } = await requireAdmin()

  // Get player's current rank
  const { data: player } = await supabase
    .from('profiles')
    .select('id, ladder_rank, full_name')
    .eq('id', playerId)
    .single()

  if (!player) throw new Error('Player not found')

  const oldRank = player.ladder_rank
  if (oldRank === newRank) return { success: true }

  // Use atomic RPC function to adjust rank (handles all shifting with row locks)
  const { error } = await supabase.rpc('adjust_player_rank', {
    target_player_id: playerId,
    new_rank: newRank
  })

  if (error) throw error

  // Notify player of rank change
  if (oldRank !== null) {
    await notifyRankChanged(playerId, oldRank, newRank)
  }

  revalidatePath('/admin')
  revalidatePath('/dashboard')
  revalidatePath('/standings')

  return { success: true }
}

// ==================== DISPUTE RESOLUTION ====================

export async function resolveDispute(
  matchId: string,
  winnerId: string,
  challengerScore: number,
  defenderScore: number
) {
  const { supabase } = await requireAdmin()

  const { data: match } = await supabase
    .from('matches')
    .select('*')
    .eq('id', matchId)
    .single()

  if (!match) throw new Error('Match not found')
  if (match.status !== 'disputed') throw new Error('Match is not disputed')

  // Get participants for rank calculation and notifications
  const loserId = match.challenger_id === winnerId ? match.defender_id : match.challenger_id
  
  const { data: participants } = await supabase
    .from('profiles')
    .select('id, full_name, ladder_rank')
    .in('id', [winnerId, loserId])

  const winnerProfile = participants?.find(p => p.id === winnerId)
  const loserProfile = participants?.find(p => p.id === loserId)
  
  const winnerOldRank = winnerProfile?.ladder_rank
  const loserOldRank = loserProfile?.ladder_rank

  // Update match with admin decision - THIS TRIGGERS THE DB LADDER LOGIC
  const { error: matchError } = await supabase.from('matches').update({
    winner_id: winnerId,
    score_challenger: challengerScore,
    score_defender: defenderScore,
    status: 'completed'
  }).eq('id', matchId)

  if (matchError) throw matchError

  // Fetch NEW ranks to see if they changed
  const { data: updatedParticipants } = await supabase
    .from('profiles')
    .select('id, ladder_rank')
    .in('id', [winnerId, loserId])

  const winnerNewRank = updatedParticipants?.find(p => p.id === winnerId)?.ladder_rank
  const loserNewRank = updatedParticipants?.find(p => p.id === loserId)?.ladder_rank

  // Notify players about resolution and rank changes
  if (winnerProfile && loserProfile) {
    if (winnerOldRank && winnerNewRank && winnerNewRank !== winnerOldRank) {
      await notifyRankChanged(winnerId, winnerOldRank, winnerNewRank)
    }
    if (loserOldRank && loserNewRank && loserNewRank !== loserOldRank) {
      await notifyRankChanged(loserId, loserOldRank, loserNewRank)
    }

    await createNotification({
      userId: winnerId,
      type: 'match_completed',
      title: 'Dispute Resolved',
      body: `Admin resolved the match - you won against ${loserProfile.full_name}`,
      data: { matchId }
    })

    await createNotification({
      userId: loserId,
      type: 'match_completed',
      title: 'Dispute Resolved',
      body: `Admin resolved the match - ${winnerProfile.full_name} won`,
      data: { matchId }
    })
  }

  revalidatePath('/admin')
  revalidatePath('/dashboard')

  return { success: true }
}

export async function getDisputedMatches() {
  const { supabase } = await requireAdmin()

  const { data } = await supabase
    .from('matches')
    .select(`
      *,
      challenger:profiles!matches_challenger_id_fkey(id, full_name, ladder_rank),
      defender:profiles!matches_defender_id_fkey(id, full_name, ladder_rank)
    `)
    .eq('status', 'disputed')
    .order('created_at', { ascending: false })

  return data || []
}

// ==================== VENUE MANAGEMENT ====================

export async function createVenue(name: string, address: string) {
  const { supabase } = await requireAdmin()

  const { data, error } = await supabase
    .from('venues')
    .insert({ name, address })
    .select()
    .single()

  if (error) throw error

  revalidatePath('/admin')
  revalidatePath('/dashboard')

  return { success: true, venue: data }
}

export async function updateVenue(
  venueId: string,
  updates: { name?: string; address?: string; is_active?: boolean }
) {
  const { supabase } = await requireAdmin()

  const { error } = await supabase
    .from('venues')
    .update(updates)
    .eq('id', venueId)

  if (error) throw error

  revalidatePath('/admin')
  revalidatePath('/dashboard')

  return { success: true }
}

export async function deleteVenue(venueId: string) {
  const { supabase } = await requireAdmin()

  // Soft delete - just deactivate
  const { error } = await supabase
    .from('venues')
    .update({ is_active: false })
    .eq('id', venueId)

  if (error) throw error

  revalidatePath('/admin')
  revalidatePath('/dashboard')

  return { success: true }
}

// ==================== LEAGUE SETTINGS ====================

export async function updateLeagueSettings(updates: {
  challenge_range?: number
  challenge_expiry_days?: number
}) {
  const { supabase } = await requireAdmin()

  const { error } = await supabase
    .from('league_settings')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .neq('id', '00000000-0000-0000-0000-000000000000') // Update all rows (should be just 1)

  if (error) throw error

  revalidatePath('/admin')
  revalidatePath('/dashboard')

  return { success: true }
}

export async function getLeagueSettings() {
  const { supabase } = await requireAdmin()

  const { data } = await supabase
    .from('league_settings')
    .select('*')
    .single()

  return data
}

// ==================== DATA FETCHING ====================

export async function getAllPlayers() {
  const { supabase } = await requireAdmin()

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .order('ladder_rank', { ascending: true, nullsFirst: false })

  return data || []
}

export async function getAllVenues() {
  const { supabase } = await requireAdmin()

  const { data } = await supabase
    .from('venues')
    .select('*')
    .order('name', { ascending: true })

  return data || []
}
