'use client'
import { useState } from 'react'
import { X, Trophy, Minus, Plus } from 'lucide-react'
import { submitMatchResult } from '@/app/actions/matches'

interface Profile {
  id: string
  full_name: string
}

interface Match {
  id: string
  challenger_id: string
  defender_id: string
  discipline: string
  race_to: number
}

interface ResultDrawerProps {
  match: Match
  profiles: Profile[]
  onClose: () => void
}

export default function ResultDrawer({ match, profiles, onClose }: ResultDrawerProps) {
  const [challengerScore, setChallengerScore] = useState(0)
  const [defenderScore, setDefenderScore] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const challenger = profiles?.find((p) => p.id === match.challenger_id)
  const defender = profiles?.find((p) => p.id === match.defender_id)

  const winnerId = challengerScore > defenderScore ? match.challenger_id : match.defender_id
  const canSubmit = (challengerScore >= match.race_to || defenderScore >= match.race_to) && challengerScore !== defenderScore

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
      <div className="w-full max-w-md bg-[#06080f] rounded-t-[3rem] p-8 border-t border-emerald-500/30">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black uppercase italic">Submit Result</h2>
          <button onClick={onClose} className="p-2 bg-white/5 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[10px] text-slate-500 uppercase font-black mb-6 text-center">
          {match.discipline} • Race to {match.race_to}
        </p>

        {/* Challenger Score */}
        <div className={`p-4 rounded-2xl border mb-4 ${challengerScore > defenderScore ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/5 bg-white/5'}`}>
          <div className="flex justify-between items-center">
            <div>
              <p className="font-bold text-sm">{challenger?.full_name || 'Challenger'}</p>
              <p className="text-[10px] text-slate-500 uppercase font-black">Challenger</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setChallengerScore(Math.max(0, challengerScore - 1))}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-3xl font-black w-12 text-center">{challengerScore}</span>
              <button
                onClick={() => setChallengerScore(Math.min(match.race_to, challengerScore + 1))}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Defender Score */}
        <div className={`p-4 rounded-2xl border mb-6 ${defenderScore > challengerScore ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/5 bg-white/5'}`}>
          <div className="flex justify-between items-center">
            <div>
              <p className="font-bold text-sm">{defender?.full_name || 'Defender'}</p>
              <p className="text-[10px] text-slate-500 uppercase font-black">Defender</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDefenderScore(Math.max(0, defenderScore - 1))}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-3xl font-black w-12 text-center">{defenderScore}</span>
              <button
                onClick={() => setDefenderScore(Math.min(match.race_to, defenderScore + 1))}
                className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Winner Preview */}
        {canSubmit && (
          <div className="flex items-center justify-center gap-2 mb-6 text-emerald-500">
            <Trophy className="w-4 h-4" />
            <p className="text-xs font-black uppercase">
              {challengerScore > defenderScore ? challenger?.full_name : defender?.full_name} wins!
            </p>
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={!canSubmit || isSubmitting}
          className="w-full bg-emerald-600 py-5 rounded-2xl font-black uppercase tracking-widest disabled:opacity-20"
        >
          {isSubmitting ? 'Submitting...' : 'Confirm Result'}
        </button>
      </div>
    </div>
  )
}
