import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import { ArrowLeft, Crown } from 'lucide-react'

export default async function StandingsPage() {
  const supabase = await createClient()
  const { data: standings } = await supabase.from('league_standings').select('*')

  return (
    <div className="min-h-screen bg-[#06080f] text-white">
      <header className="sticky top-0 z-10 bg-[#06080f]/80 px-6 py-4 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="rounded-full p-2 hover:bg-white/5">
            <ArrowLeft size={20} className="text-white" />
          </Link>
          <h1 className="text-lg font-black uppercase">Leaderboard</h1>
        </div>
      </header>

      <main className="p-4">
        <div className="space-y-2">
          {standings?.map((player, index) => (
            <div
              key={player.id}
              className={`bg-[#121721] p-4 rounded-2xl border flex items-center gap-4 ${
                index === 0 ? 'border-yellow-500/50' : 'border-white/5'
              }`}
            >
              {/* Rank */}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black ${
                index === 0 ? 'bg-yellow-500/20 text-yellow-500' :
                index === 1 ? 'bg-slate-400/20 text-slate-400' :
                index === 2 ? 'bg-amber-600/20 text-amber-600' :
                'bg-white/5 text-slate-500'
              }`}>
                {index === 0 ? <Crown className="w-5 h-5" /> : player.ladder_rank}
              </div>

              {/* Player Info */}
              <div className="flex-1">
                <p className="font-bold text-sm">{player.full_name}</p>
                <p className="text-[10px] text-slate-500 uppercase font-black">
                  Fargo {player.fargo_rating}
                </p>
              </div>

              {/* Record */}
              <div className="text-right">
                <p className="font-black text-emerald-500">{player.wins || 0}-{player.losses || 0}</p>
                <p className="text-[10px] text-slate-500 uppercase">
                  {player.win_percentage || 0}%
                </p>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
