import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import MatchHistoryClient from '@/components/MatchHistoryClient'

export default async function HistoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  // Fetch profiles and match history
  const [profilesRes, matchesRes] = await Promise.all([
    supabase.from('profiles').select('id, full_name'),
    supabase.from('matches')
      .select('id, challenger_id, defender_id, winner_id, score_challenger, score_defender, discipline, race_to, is_forfeit, updated_at')
      .or(`challenger_id.eq.${user.id},defender_id.eq.${user.id}`)
      .eq('status', 'completed')
      .order('updated_at', { ascending: false })
  ])

  return (
    <MatchHistoryClient
      matches={matchesRes.data || []}
      profiles={profilesRes.data || []}
      currentUserId={user.id}
    />
  )
}
