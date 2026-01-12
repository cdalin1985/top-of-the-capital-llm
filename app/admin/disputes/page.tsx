import { createClient } from '@/utils/supabase/server'
import DisputeResolver from '@/components/admin/DisputeResolver'

export default async function DisputesPage() {
  const supabase = await createClient()

  const { data: disputes } = await supabase
    .from('matches')
    .select(`
      *,
      challenger:profiles!matches_challenger_id_fkey(id, full_name, ladder_rank),
      defender:profiles!matches_defender_id_fkey(id, full_name, ladder_rank)
    `)
    .eq('status', 'disputed')
    .order('created_at', { ascending: false })

  return <DisputeResolver disputes={disputes || []} />
}
