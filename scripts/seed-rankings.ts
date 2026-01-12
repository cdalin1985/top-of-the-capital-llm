import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

// Load env vars from current directory
dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing API Keys in .env.local')
  process.exit(1)
}

// Initialize Admin Client
const supabase = createClient(supabaseUrl, supabaseServiceKey)

const PLAYERS = [
  { name: "Chase Dalin", rating: 540, robustness: 324 },
  { name: "Dan Hamper", rating: 637, robustness: 1319 },
  { name: "David Smith", rating: 616, robustness: 241 },
  { name: "Frank Kincl", rating: 626, robustness: 2671 },
  { name: "Dave Alderman", rating: 580, robustness: 287 },
  { name: "Mike Zahn", rating: 473, robustness: 122 },
  { name: "Mike Paliga", rating: 586, robustness: 1200 },
  { name: "Tim Webster", rating: null, robustness: null },
  { name: "Jerry Sabol", rating: 502, robustness: 626 },
  { name: "Thomas E. Kingston", rating: 475, robustness: 133 },
  { name: "Timmy Squires", rating: 558, robustness: 588 },
  { name: "Joel Selzer", rating: 429, robustness: 208 },
  { name: "Josh Fava", rating: 572, robustness: 409 },
  { name: "Eric Croft", rating: null, robustness: null },
  { name: "Louise Broksle", rating: null, robustness: null },
  { name: "Kurt Kubicka", rating: 492, robustness: 686 },
  { name: "George Cotton", rating: 399, robustness: 17 },
  { name: "Vern Carpenter", rating: null, robustness: null },
  { name: "Mike Churchill", rating: null, robustness: null },
  { name: "Chris Gomez", rating: 372, robustness: 299 },
  { name: "Matt Gilbert", rating: 450, robustness: 117 },
  { name: "Gurn Blanston", rating: null, robustness: null },
  { name: "Rob Millions", rating: null, robustness: null },
  { name: "Walker Hopkins", rating: 407, robustness: 430 },
  { name: "Janice Osborne", rating: 378, robustness: 340 },
  { name: "Anthony Jacobs", rating: 440, robustness: 620 },
  { name: "Patrick Donald", rating: null, robustness: null },
  { name: "Tim Gregor", rating: null, robustness: null },
  { name: "James McMasters", rating: null, robustness: null },
  { name: "Joe Mackay", rating: 417, robustness: 160 },
  { name: "Steve Adsem", rating: 487, robustness: 514 },
  { name: "Samantha Chase", rating: 241, robustness: 136 },
  { name: "Lea Hightshoe", rating: null, robustness: null },
  { name: "Courtney Norman", rating: 230, robustness: 213 },
  { name: "Marc Sanche", rating: 413, robustness: 294 },
  { name: "Kenny Thurman", rating: null, robustness: null },
  { name: "Roger Simmons", rating: null, robustness: null },
  { name: "Christina Talbot", rating: 469, robustness: 84 },
  { name: "Jon Nash", rating: 418, robustness: 32 },
  { name: "Sady Garrison", rating: 329, robustness: 45 },
  { name: "Justin Cavazos", rating: null, robustness: null },
  { name: "Sean Royston", rating: null, robustness: null },
  { name: "James Smith", rating: null, robustness: null },
  { name: "Zach Ledesma", rating: 492, robustness: 145 },
  { name: "Clayton Carter", rating: null, robustness: null },
  { name: "Ryan Fields", rating: null, robustness: null },
  { name: "Kris Vladic", rating: null, robustness: null },
  { name: "Nate Welch", rating: 476, robustness: 629 },
  { name: "Josh Hill", rating: 455, robustness: 1134 },
  { name: "Josh Waples", rating: 369, robustness: 212 },
  { name: "Steven Ross Brandenburg", rating: -90, robustness: 0 },
  { name: "Troy Jacobs", rating: 403, robustness: 80 },
  { name: "Makayla Ledford", rating: 294, robustness: 160 },
  { name: "Sarah Urbaniak VanCleave", rating: 447, robustness: 16 },
  { name: "Jennifer Lynn", rating: null, robustness: null },
  { name: "Walter Ryan Isenhour", rating: 478, robustness: 251 },
  { name: "Craig Rogers", rating: 393, robustness: 30 },
  { name: "Jesse Chandler", rating: 444, robustness: 76 },
  { name: "Tizer Rushford", rating: 401, robustness: 144 },
  { name: "Randy Hoag", rating: 512, robustness: 396 },
  { name: "Justin Whittenberg", rating: null, robustness: null },
  { name: "Kenrick Leistiko", rating: null, robustness: null },
  { name: "Richard Frankforter", rating: null, robustness: null },
  { name: "Brandon Lucas Parker", rating: null, robustness: null },
  { name: "James Ellington", rating: 408, robustness: 90 },
  { name: "Anita Scharf", rating: null, robustness: null },
  { name: "Ileana Hernandez", rating: null, robustness: null },
  { name: "Heather Jarvis", rating: 293, robustness: 150 },
  { name: "Keenen Blackbird", rating: 388, robustness: 104 },
  { name: "Kelly Smail", rating: 303, robustness: 236 }
]

const EMAIL_OVERRIDES: Record<string, string> = {
  "Chase Dalin": "chase.dalin@gmail.com"
}

async function listAllUsers() {
  const perPage = 1000
  let page = 1
  const users = []
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage })
    if (error) {
      throw error
    }
    users.push(...data.users)
    if (data.users.length < perPage) break
    page += 1
  }
  return users
}

async function seed() {
  const existingUsers = await listAllUsers()
  const userByEmail = new Map(existingUsers.map((u) => [u.email, u.id]))
  console.log(`🎱 Seeding ${PLAYERS.length} players...`)

  for (let i = 0; i < PLAYERS.length; i++) {
    const p = PLAYERS[i]
    const rank = i + 1
    const email = EMAIL_OVERRIDES[p.name] || `${p.name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@league.com`
    const password = 'ChangeMe123!'

    try {
      // Check if user exists
      const existingId = userByEmail.get(email)

      let userId: string

      if (existingId) {
        userId = existingId
        console.log(`   User exists: ${p.name} (${rank})`)
      } else {
        const { data, error } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: p.name }
        })
        if (error) throw error
        userId = data.user.id
        userByEmail.set(email, userId)
        console.log(`   Created user: ${p.name} (${rank})`)
      }

      // Update Profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: p.name,
          fargo_rating: p.rating || 400,
          fargo_robustness: p.robustness || 0,
          ladder_rank: rank,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)

      if (updateError) throw updateError

    } catch (err) {
      console.error(`❌ Failed ${p.name}:`, err instanceof Error ? err.message : err)
    }
  }
  console.log('✅ Seeding Complete!')
}

seed()
