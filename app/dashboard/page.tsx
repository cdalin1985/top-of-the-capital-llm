import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from '@/components/DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  // Fetch all data in parallel
  const [profilesRes, matchesRes, venuesRes] = await Promise.all([
    supabase.from('profiles').select('*').order('ladder_rank', { ascending: true }),
    supabase.from('matches').select('*'),
    supabase.from('venues').select('*').eq('is_active', true)
  ])

  const currentUser = profilesRes.data?.find(p => p.id === user.id)

  return (
    <DashboardClient
      profiles={profilesRes.data || []}
      currentUser={currentUser}
      initialMatches={matchesRes.data || []}
      venues={venuesRes.data || []}
    />
  )
}
