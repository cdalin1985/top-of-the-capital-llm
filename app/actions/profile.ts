'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateProfile(fullName: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Not authenticated')

  // Validate input
  const trimmedName = fullName.trim()
  if (trimmedName.length < 2) {
    throw new Error('Name must be at least 2 characters')
  }
  if (trimmedName.length > 50) {
    throw new Error('Name must be less than 50 characters')
  }

  const { error } = await supabase
    .from('profiles')
    .update({ full_name: trimmedName, updated_at: new Date().toISOString() })
    .eq('id', user.id)

  if (error) throw error

  revalidatePath('/profile')
  revalidatePath('/dashboard')
  revalidatePath('/standings')

  return { success: true }
}

export async function getHeadToHead(userId: string) {
  const supabase = await createClient()

  // Get all completed matches for this user
  const { data: matches } = await supabase
    .from('matches')
    .select('challenger_id, defender_id, winner_id')
    .or(`challenger_id.eq.${userId},defender_id.eq.${userId}`)
    .eq('status', 'completed')

  if (!matches) return []

  // Calculate head-to-head records
  const records: Record<string, { odlayerId: string; wins: number; losses: number }> = {}

  for (const match of matches) {
    const opponentId = match.challenger_id === userId ? match.defender_id : match.challenger_id
    const isWin = match.winner_id === userId

    if (!records[opponentId]) {
      records[opponentId] = { odlayerId: opponentId, wins: 0, losses: 0 }
    }

    if (isWin) {
      records[opponentId].wins++
    } else {
      records[opponentId].losses++
    }
  }

  // Get opponent names
  const opponentIds = Object.keys(records)
  if (opponentIds.length === 0) return []

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', opponentIds)

  const profileMap = new Map(profiles?.map(p => [p.id, p.full_name]) || [])

  // Return sorted by total matches played
  return Object.values(records)
    .map(r => ({
      odlayerId: r.odlayerId,
      opponentName: profileMap.get(r.odlayerId) || 'Unknown',
      wins: r.wins,
      losses: r.losses,
      total: r.wins + r.losses
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5) // Top 5 opponents by matches played
}

export async function getRankHistory(userId: string) {
  const supabase = await createClient()

  const { data } = await supabase
    .from('rank_history')
    .select('ladder_rank, recorded_at')
    .eq('player_id', userId)
    .order('recorded_at', { ascending: true })
    .limit(20) // Last 20 rank changes

  return data || []
}
