'use client'
import { useState } from 'react'
import { X, Trophy, Minus, Plus } from 'lucide-react'
import { submitMatchResult } from '@/app/actions/matches'
import type { MatchResult } from '@/types/database'

interface ResultDrawerMatch {
  id: string
  challenger_id: string
  defender_id: string
  discipline: string
  race_to: number
  status?: string
  challenger_result?: MatchResult | null
  defender_result?: MatchResult | null
}

interface ResultDrawerProps {
  match: ResultDrawerMatch
  profiles: { id: string; full_name: string }[]
  currentUserId: string
  onClose: () => void
}

export default function ResultDrawer({ match, profiles, currentUserId, onClose }: ResultDrawerProps) {
  const isChallenger = currentUserId === match.challenger_id
  const myResult = isChallenger ? match.challenger_result : match.defender_result

  const [challengerScore, setChallengerScore] = useState(myResult?.score_challenger ?? 0)
  const [defenderScore, setDefenderScore] = useState(myResult?.score_defender ?? 0)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const challenger = profiles?.find((p) => p.id === match.challenger_id)
  const defender = profiles?.find((p) => p.id === match.defender_id)

  const winnerId = challengerScore > defenderScore ? match.challenger_id : match.defender_id
  const isPendingVerification = match.status === 'pending_verification'
  const hasSubmitted = Boolean(myResult)
  const isLocked = isPendingVerification && hasSubmitted
  const canSubmit =
    !isLocked &&
    (challengerScore >= match.race_to || defenderScore >= match.race_to) &&
    challengerScore !== defenderScore

  const handleSubmit = async () => {
    if (!canSubmit) return
    setIsSubmitting(true)
    try {
      await submitMatchResult(match.id, winnerId, challengerScore, defenderScore)
      onClose()
    } catch (error) {
      console.error('Failed to submit result:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-[#06080f] rounded-t-[3rem] p-8 border-t border-emerald-500/30 animate-scale-in origin-bottom">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black uppercase italic">Submit Result</h2>
          <button onClick={onClose} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[10px] text-slate-500 uppercase font-black mb-6 text-center">
          {match.discipline} • Race to {match.race_to}
        </p>

        {isPendingVerification && (
          <div className="mb-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-center text-[10px] font-black uppercase text-emerald-400 animate-pulse">
            {hasSubmitted ? 'Result submitted. Waiting for opponent.' : 'Opponent submitted a result. Please confirm.'}
          </div>
        )}

        {/* Challenger Score */}
        <div className={`p-4 rounded-2xl border mb-4 transition-colors ${challengerScore > defenderScore ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/5 bg-white/5'}`}>
          <div className="flex justify-between items-center">
            <div>
              <p className="font-bold text-sm">{challenger?.full_name || 'Challenger'}</p>
              <p className="text-[10px] text-slate-500 uppercase font-black">Challenger</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setChallengerScore(Math.max(0, challengerScore - 1))}
                disabled={isLocked || isSubmitting}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 disabled:opacity-40 transition-all active:scale-90"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-3xl font-black w-12 text-center tabular-nums">{challengerScore}</span>
              <button
                onClick={() => setChallengerScore(Math.min(match.race_to, challengerScore + 1))}
                disabled={isLocked || isSubmitting}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 disabled:opacity-40 transition-all active:scale-90"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Defender Score */}
        <div className={`p-4 rounded-2xl border mb-6 transition-colors ${defenderScore > challengerScore ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/5 bg-white/5'}`}>
          <div className="flex justify-between items-center">
            <div>
              <p className="font-bold text-sm">{defender?.full_name || 'Defender'}</p>
              <p className="text-[10px] text-slate-500 uppercase font-black">Defender</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDefenderScore(Math.max(0, defenderScore - 1))}
                disabled={isLocked || isSubmitting}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 disabled:opacity-40 transition-all active:scale-90"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-3xl font-black w-12 text-center tabular-nums">{defenderScore}</span>
              <button
                onClick={() => setDefenderScore(Math.min(match.race_to, defenderScore + 1))}
                disabled={isLocked || isSubmitting}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 disabled:opacity-40 transition-all active:scale-90"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Winner Preview */}
        {canSubmit && (
          <div className="flex items-center justify-center gap-2 mb-6 text-emerald-500 animate-fade-in-up">
            <Trophy className="w-4 h-4" />
            <p className="text-xs font-black uppercase">
              {challengerScore > defenderScore ? challenger?.full_name : defender?.full_name} wins!
            </p>
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={!canSubmit || isSubmitting}
          className="w-full bg-emerald-600 hover:bg-emerald-500 py-5 rounded-2xl font-black uppercase tracking-widest disabled:opacity-20 transition-all active:scale-95 shadow-[0_0_30px_rgba(16,185,129,0.2)]"
        >
          {isSubmitting ? 'Submitting...' : isLocked ? 'Waiting for Confirmation' : 'Confirm Result'}
        </button>
      </div>
    </div>
  )
}
