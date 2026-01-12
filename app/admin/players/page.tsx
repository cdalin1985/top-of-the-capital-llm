import { createClient } from '@/utils/supabase/server'
import PlayerManager from '@/components/admin/PlayerManager'

export default async function PlayersPage() {
  const supabase = await createClient()

  const { data: players } = await supabase
    .from('profiles')
    .select('*')
    .order('ladder_rank', { ascending: true, nullsFirst: false })

  return <PlayerManager players={players || []} />
}
