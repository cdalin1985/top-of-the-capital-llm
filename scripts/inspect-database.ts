import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import path from 'path'

// Load env from .env.local
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function inspectDatabase() {
  console.log('='.repeat(60))
  console.log('SUPABASE DATABASE INSPECTION')
  console.log('='.repeat(60))
  console.log(`URL: ${supabaseUrl}`)
  console.log('')

  // Check profiles table
  console.log('-'.repeat(60))
  console.log('PROFILES TABLE')
  console.log('-'.repeat(60))
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*')
    .order('ladder_rank', { ascending: true })

  if (profilesError) {
    console.log('Error:', profilesError.message)
  } else if (!profiles || profiles.length === 0) {
    console.log('No profiles found (table is empty)')
  } else {
    console.log(`Found ${profiles.length} profiles:`)
    profiles.forEach((p, i) => {
      console.log(`  ${i + 1}. ${p.full_name} (${p.email})`)
      console.log(`     ID: ${p.id}`)
      console.log(`     Rank: #${p.ladder_rank || 'unranked'} | Fargo: ${p.fargo_rating} | Role: ${p.role}`)
    })
  }
  console.log('')

  // Check venues table
  console.log('-'.repeat(60))
  console.log('VENUES TABLE')
  console.log('-'.repeat(60))
  const { data: venues, error: venuesError } = await supabase
    .from('venues')
    .select('*')

  if (venuesError) {
    console.log('Error:', venuesError.message)
  } else if (!venues || venues.length === 0) {
    console.log('No venues found')
  } else {
    console.log(`Found ${venues.length} venues:`)
    venues.forEach((v, i) => {
      console.log(`  ${i + 1}. ${v.name} - ${v.address} (active: ${v.is_active})`)
    })
  }
  console.log('')

  // Check matches table
  console.log('-'.repeat(60))
  console.log('MATCHES TABLE')
  console.log('-'.repeat(60))
  const { data: matches, error: matchesError } = await supabase
    .from('matches')
    .select('*')
    .order('created_at', { ascending: false })

  if (matchesError) {
    console.log('Error:', matchesError.message)
  } else if (!matches || matches.length === 0) {
    console.log('No matches found')
  } else {
    console.log(`Found ${matches.length} matches:`)
    matches.forEach((m, i) => {
      console.log(`  ${i + 1}. ${m.discipline} race to ${m.race_to} | Status: ${m.status}`)
      console.log(`     Challenger: ${m.challenger_id}`)
      console.log(`     Defender: ${m.defender_id || m.opponent_id}`)
      if (m.winner_id) console.log(`     Winner: ${m.winner_id}`)
    })
  }
  console.log('')

  // Check notifications table
  console.log('-'.repeat(60))
  console.log('NOTIFICATIONS TABLE')
  console.log('-'.repeat(60))
  const { data: notifications, error: notificationsError } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10)

  if (notificationsError) {
    console.log('Error:', notificationsError.message)
  } else if (!notifications || notifications.length === 0) {
    console.log('No notifications found')
  } else {
    console.log(`Found ${notifications.length} notifications (showing latest 10):`)
    notifications.forEach((n, i) => {
      console.log(`  ${i + 1}. [${n.type}] ${n.title} - ${n.body}`)
      console.log(`     User: ${n.user_id} | Read: ${n.read}`)
    })
  }
  console.log('')

  // Check auth users
  console.log('-'.repeat(60))
  console.log('AUTH USERS')
  console.log('-'.repeat(60))
  const { data: authData, error: authError } = await supabase.auth.admin.listUsers()

  if (authError) {
    console.log('Error:', authError.message)
  } else if (!authData?.users || authData.users.length === 0) {
    console.log('No auth users found')
  } else {
    console.log(`Found ${authData.users.length} auth users:`)
    authData.users.forEach((u, i) => {
      console.log(`  ${i + 1}. ${u.email}`)
      console.log(`     ID: ${u.id}`)
      console.log(`     Created: ${u.created_at}`)
    })
  }
  console.log('')

  console.log('='.repeat(60))
  console.log('INSPECTION COMPLETE')
  console.log('='.repeat(60))
}

inspectDatabase().catch(console.error)
