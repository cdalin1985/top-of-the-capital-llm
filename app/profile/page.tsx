import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Trophy, Target, TrendingUp, Award } from 'lucide-react'

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  // Fetch user profile and match history
  const [profileRes, matchesRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('matches')
      .select('*')
      .or(`challenger_id.eq.${user.id},defender_id.eq.${user.id}`)
      .eq('status', 'completed')
      .order('updated_at', { ascending: false })
      .limit(10)
  ])

  const profile = profileRes.data
  const matches = matchesRes.data || []

  // Calculate stats
  const wins = matches.filter(m => m.winner_id === user.id).length
  const losses = matches.length - wins
  const winRate = matches.length > 0 ? Math.round((wins / matches.length) * 100) : 0

  return (
    <div className="min-h-screen bg-[#06080f] text-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#06080f]/80 px-6 py-4 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="rounded-full p-2 hover:bg-white/5">
            <ArrowLeft size={20} className="text-white" />
          </Link>
          <h1 className="text-lg font-black uppercase">My Profile</h1>
        </div>
      </header>

      <main className="p-6">
        {/* Profile Card */}
        <div className="bg-[#121721] rounded-[2rem] p-8 border border-white/5 mb-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <span className="text-3xl font-black text-emerald-500">
                {profile?.full_name?.charAt(0) || '?'}
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-black">{profile?.full_name}</h2>
              <p className="text-slate-500 text-sm">{profile?.email}</p>
            </div>
          </div>

          {/* Rank Badge */}
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Award className="w-8 h-8 text-emerald-500" />
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-black">Current Rank</p>
                <p className="text-2xl font-black text-emerald-500">#{profile?.ladder_rank || '—'}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase font-black">Fargo Rating</p>
              <p className="text-2xl font-black">{profile?.fargo_rating || '—'}</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-4">Season Stats</h3>
        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="bg-[#121721] p-4 rounded-2xl border border-white/5 text-center">
            <Trophy className="w-5 h-5 text-emerald-500 mx-auto mb-2" />
            <p className="text-2xl font-black">{wins}</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Wins</p>
          </div>
          <div className="bg-[#121721] p-4 rounded-2xl border border-white/5 text-center">
            <Target className="w-5 h-5 text-red-400 mx-auto mb-2" />
            <p className="text-2xl font-black">{losses}</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Losses</p>
          </div>
          <div className="bg-[#121721] p-4 rounded-2xl border border-white/5 text-center">
            <TrendingUp className="w-5 h-5 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-black">{winRate}%</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Win Rate</p>
          </div>
        </div>

        {/* Quick Links */}
        <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-4">Quick Links</h3>
        <div className="space-y-3">
          <Link
            href="/standings"
            className="block bg-[#121721] p-4 rounded-2xl border border-white/5 hover:border-emerald-500/30 transition-all"
          >
            <p className="font-bold">View Leaderboard</p>
            <p className="text-[10px] text-slate-500 uppercase">See where you rank</p>
          </Link>
          <Link
            href="/history"
            className="block bg-[#121721] p-4 rounded-2xl border border-white/5 hover:border-emerald-500/30 transition-all"
          >
            <p className="font-bold">Match History</p>
            <p className="text-[10px] text-slate-500 uppercase">View all your matches</p>
          </Link>
        </div>
      </main>
    </div>
  )
}
