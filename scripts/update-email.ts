import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

// 👇👇👇 CHANGE THIS TO YOUR REAL EMAIL 👇👇👇
const NEW_EMAIL = "Chase.Dalin@gmail.com" 
// 👆👆👆 CHANGE THIS TO YOUR REAL EMAIL 👆👆👆

// Load env vars from current directory
dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing API Keys. Make sure you are in the "top-of-the-capital" folder.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function updateEmail() {
  console.log(`🔄 Swapping email to: ${NEW_EMAIL}...`)

  // 1. Find the user with Rank #1 (Chase Dalin)
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('ladder_rank', 1)
    .single()

  if (!profile) {
    console.error('❌ Could not find the Rank #1 player.')
    return
  }

  console.log(`   Found Profile: ${profile.full_name} (ID: ${profile.id})`)

  // 2. Update the Auth User
  const { error } = await supabase.auth.admin.updateUserById(
    profile.id,
    { 
      email: NEW_EMAIL,
      email_confirm: true,
      user_metadata: { full_name: profile.full_name }
    }
  )

  if (error) {
    console.error('❌ Failed to update:', error.message)
    return
  }

  // 3. Update the Profile email text
  await supabase.from('profiles').update({ email: NEW_EMAIL }).eq('id', profile.id)

  console.log('✅ SUCCESS!')
  console.log(`   You can now log in with: ${NEW_EMAIL}`)
  console.log('   Password is still: ChangeMe123!')
}

updateEmail()
