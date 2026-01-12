import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import LiveScoreboard from '@/components/LiveScoreboard'
import StreamControls from '@/components/StreamControls'
import StreamPlayer from '@/components/StreamPlayer'

type Props = {
  params: Promise<{ id: string }>
}

export default async function LiveMatchPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch match with profiles
  const { data: match } = await supabase
    .from('matches')
    .select(`
      *,
      challenger:profiles!matches_challenger_id_fkey(full_name),
      defender:profiles!matches_defender_id_fkey(full_name)
    `)
    .eq('id', id)
    .single()

  if (!match) notFound()

  const isParticipant = user?.id === match.challenger_id || user?.id === match.defender_id
  const isLive = match.is_live || false // Default to false if column missing

  return (
    <div className="min-h-screen bg-[#06080f] text-white p-4">
      {/* Header */}
      <header className="flex items-center gap-4 mb-6">
        <Link href="/dashboard" className="rounded-full p-2 hover:bg-white/5 bg-[#121721] border border-white/5">
          <ArrowLeft size={20} className="text-white" />
        </Link>
        <div>
          <h1 className="text-lg font-black uppercase tracking-wide">Live Match Center</h1>
          <p className="text-xs text-slate-500 font-bold">{match.discipline} • Race to {match.race_to}</p>
        </div>
      </header>

      <div className="max-w-md mx-auto">
        {/* Video Player (Visible to everyone if live) */}
        {match.mux_playback_id && isLive && (
          <StreamPlayer playbackId={match.mux_playback_id} />
        )}

        {/* Stream Controls (Only for participants) */}
        <StreamControls 
          matchId={match.id}
          isLive={isLive}
          isParticipant={isParticipant}
        />

        {/* Scoreboard */}
        <LiveScoreboard 
          matchId={match.id}
          initialChallengerScore={match.current_score_challenger || 0}
          initialDefenderScore={match.current_score_defender || 0}
          challengerName={match.challenger?.full_name || 'Challenger'}
          defenderName={match.defender?.full_name || 'Defender'}
          raceTo={match.race_to}
          isParticipant={isParticipant}
        />

        {/* Footer Actions */}
        {isParticipant && (
          <div className="mt-8 text-center">
             <Link 
               href={`/match/${match.id}/finish`} // We can link to a finish page or just dashboard
               className="text-xs text-slate-500 hover:text-white underline transition-colors"
             >
               Go to Result Submission
             </Link>
          </div>
        )}
      </div>
    </div>
  )
}
