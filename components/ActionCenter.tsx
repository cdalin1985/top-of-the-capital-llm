'use client'
import { Trophy, Clock, AlertCircle, Calendar, ArrowRight, Zap, CheckCircle2, Swords } from 'lucide-react'
import type { Match } from '@/types/database'
import { formatDistanceToNow } from 'date-fns'

interface ActionCenterProfile {
  id: string
  full_name: string
  ladder_rank: number | null
}

interface ActionCenterProps {
  currentUser: ActionCenterProfile
  matches: Match[]
  profiles: ActionCenterProfile[]
  onOpenSchedule: (match: Match) => void
  onOpenResult: (match: Match) => void
  onOpenLive: (matchId: string) => void
}

export default function ActionCenter({ 
  currentUser, 
  matches, 
  profiles, 
  onOpenSchedule, 
  onOpenResult,
  onOpenLive
}: ActionCenterProps) {
  
  // 1. Pending Challenges (Defender needs to accept/schedule)
  const pendingChallenges = matches.filter(
    (m) => m.status === 'challenged' && m.defender_id === currentUser.id
  )

  // 2. Pending Verification (User needs to verify result submitted by opponent)
  // Logic: Status is pending_verification, and I am involved, and I haven't submitted OR I need to confirm.
  // Actually, ResultDrawer handles the "state". If status is pending_verification, it means ONE person submitted.
  // We need to know if *I* was the one who submitted.
  // If I submitted, I'm waiting. If I didn't, I need to verify.
  const verificationsNeeded = matches.filter((m) => {
    if (m.status !== 'pending_verification') return false
    const isChallenger = m.challenger_id === currentUser.id
    const myResult = isChallenger ? m.challenger_result : m.defender_result
    // If I haven't submitted a result object, I need to verify
    return !myResult
  })

  // 3. Live Matches (I am playing right now)
  const liveMatches = matches.filter((m) => 
    m.status === 'in_progress' && 
    (m.challenger_id === currentUser.id || m.defender_id === currentUser.id)
  )

  // 4. Scheduled Matches (Upcoming)
  const scheduledMatches = matches.filter((m) => 
    m.status === 'scheduled' && 
    (m.challenger_id === currentUser.id || m.defender_id === currentUser.id)
  )

  const hasActions = pendingChallenges.length > 0 || verificationsNeeded.length > 0 || liveMatches.length > 0

  if (!hasActions && scheduledMatches.length === 0) {
    // Empty State - Maybe encourage a challenge?
    // We'll let the main UI handle the "Challenge" button on the player list.
    // Or return a "Good to go" card.
    return (
      <div className="px-4 pt-4 mb-2">
         <div className="bg-gradient-to-r from-emerald-900/40 to-[#06080f] border border-emerald-500/20 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-emerald-400 font-black uppercase text-xs tracking-widest mb-1">All Caught Up</p>
              <p className="text-white font-bold text-sm">Ready to climb the ladder?</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-emerald-500" />
            </div>
         </div>
      </div>
    )
  }

  return (
    <div className="px-4 pt-4 space-y-3">
      {/* Header Label */}
      <h2 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] ml-1">Action Center</h2>

      {/* LIVE MATCHES */}
      {liveMatches.map((match, index) => {
        const opponentId = match.challenger_id === currentUser.id ? match.defender_id : match.challenger_id
        const opponent = profiles.find(p => p.id === opponentId)
        
        return (
          <button 
            key={match.id}
            onClick={() => onOpenLive(match.id)}
            className={`w-full relative group overflow-hidden rounded-2xl border border-red-500/50 bg-[#1a0f0f] animate-fade-in-up delay-${index * 75} hover:scale-[1.02] active:scale-95 transition-all duration-300 shadow-lg shadow-red-900/10`}
            style={{ animationFillMode: 'both' }}
          >
            <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-40 transition-opacity">
              <Zap className="w-12 h-12 text-red-500" />
            </div>
            <div className="p-4 flex items-center justify-between relative z-10">
              <div className="text-left">
                <div className="flex items-center gap-2 mb-1">
                  <span className="animate-pulse w-2 h-2 rounded-full bg-red-500"></span>
                  <p className="text-[10px] font-black uppercase text-red-400 tracking-widest">Match in Progress</p>
                </div>
                <p className="font-bold text-white text-lg">vs {opponent?.full_name}</p>
                <p className="text-slate-400 text-xs font-medium">Race to {match.race_to} • {match.discipline}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-red-500 flex items-center justify-center shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse">
                <ArrowRight className="w-5 h-5 text-white" />
              </div>
            </div>
          </button>
        )
      })}

      {/* VERIFICATIONS NEEDED */}
      {verificationsNeeded.map((match, index) => {
        const opponentId = match.challenger_id === currentUser.id ? match.defender_id : match.challenger_id
        const opponent = profiles.find(p => p.id === opponentId)
        // Offset delay by live matches count
        const delay = (liveMatches.length + index) * 75

        return (
          <button 
            key={match.id}
            onClick={() => onOpenResult(match)}
            className={`w-full relative group overflow-hidden rounded-2xl border border-yellow-500/50 bg-yellow-500/5 hover:bg-yellow-500/10 transition-all duration-300 animate-fade-in-up hover:scale-[1.02] active:scale-95`}
            style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
          >
            <div className="p-4 flex items-center justify-between">
              <div className="text-left">
                <p className="text-[10px] font-black uppercase text-yellow-500 tracking-widest mb-1 flex items-center gap-2">
                  <AlertCircle className="w-3 h-3" /> Verify Result
                </p>
                <p className="font-bold text-white text-sm">vs {opponent?.full_name}</p>
                <p className="text-slate-400 text-xs">Opponent submitted score</p>
              </div>
              <div className="bg-yellow-500/20 p-2 rounded-xl group-hover:bg-yellow-500/30 transition-colors">
                <CheckCircle2 className="w-6 h-6 text-yellow-500" />
              </div>
            </div>
          </button>
        )
      })}

      {/* PENDING CHALLENGES */}
      {pendingChallenges.map((match, index) => {
        const challenger = profiles.find(p => p.id === match.challenger_id)
        // Offset delay
        const delay = (liveMatches.length + verificationsNeeded.length + index) * 75
        
        return (
          <button 
            key={match.id}
            onClick={() => onOpenSchedule(match)}
            className={`w-full relative group overflow-hidden rounded-2xl border border-emerald-500/50 bg-gradient-to-br from-emerald-900/20 to-[#06080f] hover:border-emerald-500 transition-all duration-300 animate-fade-in-up hover:scale-[1.02] active:scale-95`}
            style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
          >
            <div className="p-4 flex items-center justify-between">
              <div className="text-left">
                <p className="text-[10px] font-black uppercase text-emerald-400 tracking-widest mb-1 flex items-center gap-2">
                  <Swords className="w-3 h-3" /> New Challenge
                </p>
                <p className="font-bold text-white text-lg">{challenger?.full_name}</p>
                <p className="text-slate-400 text-xs">Rank #{challenger?.ladder_rank} • {match.discipline}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-emerald-500 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)] group-hover:scale-110 transition-transform">
                <Calendar className="w-5 h-5 text-white" />
              </div>
            </div>
          </button>
        )
      })}

      {/* SCHEDULED MATCHES (Immediate Action if needed, otherwise just info) */}
      {scheduledMatches.map((match, index) => {
        // Only show here if it's not live (handled above)
        if (match.status === 'in_progress') return null

        const opponentId = match.challenger_id === currentUser.id ? match.defender_id : match.challenger_id
        const opponent = profiles.find(p => p.id === opponentId)
        const date = match.scheduled_time ? new Date(match.scheduled_time) : new Date()
        const isToday = new Date().toDateString() === date.toDateString()

        // Offset delay
        const delay = (liveMatches.length + verificationsNeeded.length + pendingChallenges.length + index) * 75

        return (
          <button 
            key={match.id}
            onClick={() => onOpenResult(match)}
            className={`w-full relative group overflow-hidden rounded-2xl border bg-[#121721] transition-all duration-300 text-left animate-fade-in-up hover:scale-[1.01] active:scale-98 ${isToday ? 'border-white/20' : 'border-white/5 opacity-80'}`}
            style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
          >
             <div className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest mb-1 flex items-center gap-2">
                  <Clock className="w-3 h-3" /> {isToday ? 'Today' : formatDistanceToNow(date, { addSuffix: true })}
                </p>
                <p className="font-bold text-white text-sm">vs {opponent?.full_name}</p>
              </div>
               {isToday && (
                  <div className="px-3 py-1 rounded-lg bg-white/10 text-[10px] font-black uppercase text-white animate-pulse">
                    Ready
                  </div>
               )}
             </div>
          </button>
        )
      })}
    </div>
  )
}
