import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from '@/components/DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  // Fetch all data in parallel
  const [profilesRes, matchesRes, venuesRes, settingsRes] = await Promise.all([
    supabase.from('profiles').select('*').order('ladder_rank', { ascending: true }),
    supabase.from('matches').select('*'),
    supabase.from('venues').select('*').eq('is_active', true),
    supabase.from('league_settings').select('*').single()
  ])

  const currentUser = profilesRes.data?.find(p => p.id === user.id)
  
  if (!currentUser) {
    // If the profile doesn't exist yet (race condition with DB trigger), show a waiting state
    // instead of trying to manually fix it.
    return (
      <div className="min-h-screen bg-[#06080f] text-white flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-3">
          <h1 className="text-xl font-black uppercase">Setting up Profile...</h1>
          <p className="text-sm text-slate-400">
            We are initializing your league profile. This should only take a moment.
          </p>
          <p className="text-[10px] text-slate-500 uppercase font-black">
            Refresh the page in a few seconds.
          </p>
        </div>
      </div>
    )
  }

  return (
    <DashboardClient
      profiles={profilesRes.data || []}
      currentUser={currentUser}
      initialMatches={matchesRes.data || []}
      venues={venuesRes.data || []}
      challengeRange={settingsRes.data?.challenge_range ?? 5}
    />
  )
}