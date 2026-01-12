import { createClient } from '@/utils/supabase/server'
import SettingsPanel from '@/components/admin/SettingsPanel'

export default async function SettingsPage() {
  const supabase = await createClient()

  const { data: settings } = await supabase
    .from('league_settings')
    .select('*')
    .single()

  return <SettingsPanel settings={settings} />
}
