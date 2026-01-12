import { createClient } from '@/utils/supabase/server'
import VenueManager from '@/components/admin/VenueManager'

export default async function VenuesPage() {
  const supabase = await createClient()

  const { data: venues } = await supabase
    .from('venues')
    .select('*')
    .order('name', { ascending: true })

  return <VenueManager venues={venues || []} />
}
