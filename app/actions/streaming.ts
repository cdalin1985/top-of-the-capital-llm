'use server'

import { createClient } from '@/utils/supabase/server'
import Mux from '@mux/mux-node'
import { revalidatePath } from 'next/cache'

const mux = new Mux({
  tokenId: process.env.MUX_TOKEN_ID,
  tokenSecret: process.env.MUX_TOKEN_SECRET
})

export async function startMatchStream(matchId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Not authenticated')

  // 1. Verify user is participant
  const { data: match } = await supabase
    .from('matches')
    .select('*')
    .eq('id', matchId)
    .single()

  if (!match) throw new Error('Match not found')
  if (match.challenger_id !== user.id && match.defender_id !== user.id) {
    throw new Error('Not authorized to stream this match')
  }

  // 2. Create Mux Live Stream
  // We use standard RTMP input
  const stream = await mux.video.liveStreams.create({
    playback_policy: ['public'],
    new_asset_settings: { playback_policy: ['public'] },
    reconnect_window: 60 // Allow 60s disconnect before finishing
  })

  if (!stream.id || !stream.stream_key) {
    throw new Error('Failed to create stream')
  }

  // 3. Store Stream Key securely
  const { error: secretError } = await supabase
    .from('match_secrets')
    .upsert({ match_id: matchId, stream_key: stream.stream_key })

  if (secretError) {
    // If table doesn't exist (migration not run), we might fail here.
    // Fallback: This will fail if the user hasn't run the migration.
    throw new Error('Database not ready for streaming (Migration required)')
  }

  // 4. Update Match Public Info
  const playbackId = stream.playback_ids?.[0]?.id

  const { error: updateError } = await supabase
    .from('matches')
    .update({
      status: 'in_progress',
      is_live: true,
      mux_stream_id: stream.id,
      mux_playback_id: playbackId,
      updated_at: new Date().toISOString()
    })
    .eq('id', matchId)

  if (updateError) throw updateError

  revalidatePath('/dashboard')
  revalidatePath(`/match/${matchId}`)

  return {
    success: true,
    serverUrl: 'rtmps://global-live.mux.com:443/app',
    streamKey: stream.stream_key
  }
}

export async function endMatchStream(matchId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Not authenticated')

  // Get stream ID
  const { data: match } = await supabase
    .from('matches')
    .select('mux_stream_id, challenger_id, defender_id')
    .eq('id', matchId)
    .single()

  if (!match) throw new Error('Match not found')
  if (match.challenger_id !== user.id && match.defender_id !== user.id) {
    throw new Error('Not authorized')
  }

  // Stop/Delete Mux Stream
  if (match.mux_stream_id) {
    try {
      await mux.video.liveStreams.delete(match.mux_stream_id)
    } catch (e) {
      console.warn('Failed to delete mux stream:', e)
    }
  }

  // Update DB
  await supabase
    .from('matches')
    .update({
      is_live: false,
      mux_stream_id: null,
      // We keep the status as in_progress until they submit the result
    })
    .eq('id', matchId)

  revalidatePath('/dashboard')
  revalidatePath(`/match/${matchId}`)
  
  return { success: true }
}

export async function updateLiveScore(matchId: string, challengerScore: number, defenderScore: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Not authenticated')

  // Check auth
  const { data: match } = await supabase
    .from('matches')
    .select('challenger_id, defender_id')
    .eq('id', matchId)
    .single()

  if (!match) throw new Error('Match not found')
  if (match.challenger_id !== user.id && match.defender_id !== user.id) {
    throw new Error('Not authorized')
  }

  const { error } = await supabase
    .from('matches')
    .update({
      current_score_challenger: challengerScore,
      current_score_defender: defenderScore,
      updated_at: new Date().toISOString()
    })
    .eq('id', matchId)

  if (error) throw error

  // We don't revalidatePath everywhere to avoid flickering, 
  // the client should use optimistic updates or realtime subscription.
  // But for now, we'll revalidate the specific match page.
  revalidatePath(`/match/${matchId}/live`)
  
  return { success: true }
}

export async function getStreamCredentials(matchId: string) {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('match_secrets')
    .select('stream_key')
    .eq('match_id', matchId)
    .single()

  if (!data) return null

  return {
    serverUrl: 'rtmps://global-live.mux.com:443/app',
    streamKey: data.stream_key
  }
}
