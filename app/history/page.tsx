import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Trophy, X } from 'lucide-react'

export default async function HistoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  // Fetch profiles and match history
  const [profilesRes, matchesRes] = await Promise.all([
    supabase.from('profiles').select('id, full_name'),
    supabase.from('matches')
      .select('*')
      .or(`challenger_id.eq.${user.id},defender_id.eq.${user.id}`)
      .eq('status', 'completed')
      .order('updated_at', { ascending: false })
  ])

  const profiles = profilesRes.data || []
  const matches = matchesRes.data || []

  interface Match {
    id: string
    challenger_id: string
    defender_id: string
    winner_id: string | null
    score_challenger: number
    score_defender: number
    discipline: string
    race_to: number
    updated_at: string
  }

  const getOpponent = (match: Match) => {
    const opponentId = match.challenger_id === user.id ? match.defender_id : match.challenger_id
    return profiles.find(p => p.id === opponentId)
  }

  const isWin = (match: Match) => match.winner_id === user.id

  const getScore = (match: Match) => {
    if (match.challenger_id === user.id) {
      return `${match.score_challenger} - ${match.score_defender}`
    }
    return `${match.score_defender} - ${match.score_challenger}`
  }

  return (
    <div className="min-h-screen bg-[#06080f] text-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#06080f]/80 px-6 py-4 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="rounded-full p-2 hover:bg-white/5">
            <ArrowLeft size={20} className="text-white" />
          </Link>
          <h1 className="text-lg font-black uppercase">Match History</h1>
        </div>
      </header>

      <main className="p-6">
        {matches.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-500 text-sm">No matches played yet</p>
            <Link href="/dashboard" className="text-emerald-500 text-sm font-bold mt-2 inline-block">
              Challenge someone!
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {(matches as Match[]).map((match) => {
              const opponent = getOpponent(match)
              const won = isWin(match)
              const matchDate = new Date(match.updated_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })

              return (
                <div
                  key={match.id}
                  className={`bg-[#121721] p-4 rounded-2xl border ${
                    won ? 'border-emerald-500/30' : 'border-red-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        won ? 'bg-emerald-500/20' : 'bg-red-500/20'
                      }`}>
                        {won ? (
                          <Trophy className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <X className="w-5 h-5 text-red-400" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-sm">
                          {won ? 'Won' : 'Lost'} vs {opponent?.full_name || 'Unknown'}
                        </p>
                        <p className="text-[10px] text-slate-500 uppercase font-black">
                          {match.discipline} • Race to {match.race_to}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-xl font-black ${won ? 'text-emerald-500' : 'text-red-400'}`}>
                        {getScore(match)}
                      </p>
                      <p className="text-[10px] text-slate-500">{matchDate}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
