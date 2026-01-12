'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { updateLiveScore } from '@/app/actions/streaming'
import { Minus, Plus, RefreshCw } from 'lucide-react'

interface LiveScoreboardProps {
  matchId: string
  initialChallengerScore: number
  initialDefenderScore: number
  challengerName: string
  defenderName: string
  raceTo: number
  isParticipant: boolean
}

export default function LiveScoreboard({
  matchId,
  initialChallengerScore,
  initialDefenderScore,
  challengerName,
  defenderName,
  raceTo,
  isParticipant
}: LiveScoreboardProps) {
  const [challengerScore, setChallengerScore] = useState(initialChallengerScore)
  const [defenderScore, setDefenderScore] = useState(initialDefenderScore)
  const [isUpdating, setIsUpdating] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    // Subscribe to real-time updates
    const channel = supabase
      .channel(`match-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'matches',
          filter: `id=eq.${matchId}`
        },
        (payload) => {
          const newRow = payload.new as { current_score_challenger: number; current_score_defender: number }
          setChallengerScore(newRow.current_score_challenger)
          setDefenderScore(newRow.current_score_defender)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [matchId, supabase])

  const handleUpdate = async (cScore: number, dScore: number) => {
    // Optimistic update
    setChallengerScore(cScore)
    setDefenderScore(dScore)
    
    if (!isParticipant) return

    setIsUpdating(true)
    try {
      await updateLiveScore(matchId, cScore, dScore)
    } catch (error) {
      console.error('Failed to update score', error)
      // Revert on error? Or rely on realtime to fix it.
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="bg-[#121721] border border-white/10 rounded-3xl p-6 mb-6">
      <div className="flex justify-between items-center text-center">
        
        {/* Challenger */}
        <div className="flex-1">
          <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2 truncate px-2">
            {challengerName}
          </p>
          <div className="text-6xl font-black text-white mb-4">{challengerScore}</div>
          
          {isParticipant && (
            <div className="flex justify-center gap-3">
              <button
                onClick={() => handleUpdate(Math.max(0, challengerScore - 1), defenderScore)}
                className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                disabled={isUpdating}
              >
                <Minus size={16} />
              </button>
              <button
                onClick={() => handleUpdate(Math.min(raceTo, challengerScore + 1), defenderScore)}
                className="w-10 h-10 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-500 flex items-center justify-center transition-colors"
                disabled={isUpdating}
              >
                <Plus size={16} />
              </button>
            </div>
          )}
        </div>

        {/* VS / Race */}
        <div className="px-4">
          <div className="text-slate-600 font-black text-xl">VS</div>
          <div className="text-[10px] text-slate-500 font-bold uppercase mt-1">
            Race to {raceTo}
          </div>
          {isUpdating && <RefreshCw size={12} className="text-slate-500 animate-spin mx-auto mt-2" />}
        </div>

        {/* Defender */}
        <div className="flex-1">
          <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-2 truncate px-2">
            {defenderName}
          </p>
          <div className="text-6xl font-black text-white mb-4">{defenderScore}</div>
          
          {isParticipant && (
            <div className="flex justify-center gap-3">
              <button
                onClick={() => handleUpdate(challengerScore, Math.max(0, defenderScore - 1))}
                className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                disabled={isUpdating}
              >
                <Minus size={16} />
              </button>
              <button
                onClick={() => handleUpdate(challengerScore, Math.min(raceTo, defenderScore + 1))}
                className="w-10 h-10 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-500 flex items-center justify-center transition-colors"
                disabled={isUpdating}
              >
                <Plus size={16} />
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
