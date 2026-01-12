'use client'
import { useState } from 'react'
import { AlertTriangle, Trophy, Check, Minus, Plus } from 'lucide-react'
import { resolveDispute } from '@/app/actions/admin'
import { Match, MatchResult } from '@/types/database'

interface DisputeWithProfiles extends Match {
  challenger: { id: string; full_name: string; ladder_rank: number | null }
  defender: { id: string; full_name: string; ladder_rank: number | null }
}

interface DisputeResolverProps {
  disputes: DisputeWithProfiles[]
}

export default function DisputeResolver({ disputes }: DisputeResolverProps) {
  const [resolvingId, setResolvingId] = useState<string | null>(null)
  const [winnerId, setWinnerId] = useState<string>('')
  const [challengerScore, setChallengerScore] = useState(0)
  const [defenderScore, setDefenderScore] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleResolve = async (matchId: string) => {
    if (!winnerId) {
      alert('Please select a winner')
      return
    }
    setIsSubmitting(true)
    try {
      await resolveDispute(matchId, winnerId, challengerScore, defenderScore)
      setResolvingId(null)
      setWinnerId('')
      setChallengerScore(0)
      setDefenderScore(0)
    } catch (error) {
      console.error('Failed to resolve dispute:', error)
      alert('Failed to resolve dispute')
    } finally {
      setIsSubmitting(false)
    }
  }

  const startResolving = (dispute: DisputeWithProfiles) => {
    setResolvingId(dispute.id)
    // Pre-fill with challenger's result if available
    const challengerResult = dispute.challenger_result as MatchResult | undefined
    const defenderResult = dispute.defender_result as MatchResult | undefined

    if (challengerResult) {
      setChallengerScore(challengerResult.score_challenger)
      setDefenderScore(challengerResult.score_defender)
      setWinnerId(challengerResult.winner_id)
    } else if (defenderResult) {
      setChallengerScore(defenderResult.score_challenger)
      setDefenderScore(defenderResult.score_defender)
      setWinnerId(defenderResult.winner_id)
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-black uppercase">Dispute Resolution</h2>

      {disputes.length === 0 ? (
        <div className="text-center py-10 bg-[#121721] rounded-2xl border border-white/5">
          <AlertTriangle className="w-10 h-10 text-slate-700 mx-auto mb-3" />
          <p className="text-slate-500">No disputes to resolve</p>
        </div>
      ) : (
        <div className="space-y-4">
          {disputes.map((dispute) => {
            const challengerResult = dispute.challenger_result as MatchResult | undefined
            const defenderResult = dispute.defender_result as MatchResult | undefined
            const isResolving = resolvingId === dispute.id

            return (
              <div
                key={dispute.id}
                className="bg-[#121721] p-4 rounded-2xl border border-red-500/30"
              >
                {/* Match Info */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-4">
                  <div>
                    <p className="font-bold">
                      {dispute.challenger.full_name} vs {dispute.defender.full_name}
                    </p>
                    <p className="text-[10px] text-slate-500 uppercase font-black">
                      {dispute.discipline} • Race to {dispute.race_to}
                    </p>
                  </div>
                  <div className="bg-red-500/20 px-2 py-1 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                  </div>
                </div>

                {/* Claimed Results */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-[10px] text-slate-500 uppercase font-black mb-1">
                      {dispute.challenger.full_name} claims:
                    </p>
                    {challengerResult ? (
                      <p className="text-sm font-bold">
                        Winner: {challengerResult.winner_id === dispute.challenger_id
                          ? dispute.challenger.full_name
                          : dispute.defender.full_name}
                        <br />
                        Score: {challengerResult.score_challenger} - {challengerResult.score_defender}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">Not submitted</p>
                    )}
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-[10px] text-slate-500 uppercase font-black mb-1">
                      {dispute.defender.full_name} claims:
                    </p>
                    {defenderResult ? (
                      <p className="text-sm font-bold">
                        Winner: {defenderResult.winner_id === dispute.challenger_id
                          ? dispute.challenger.full_name
                          : dispute.defender.full_name}
                        <br />
                        Score: {defenderResult.score_challenger} - {defenderResult.score_defender}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-500">Not submitted</p>
                    )}
                  </div>
                </div>

                {isResolving ? (
                  <div className="space-y-4">
                    {/* Winner Selection */}
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase font-black mb-2">Select Winner</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          onClick={() => setWinnerId(dispute.challenger_id)}
                          className={`p-3 rounded-xl font-bold text-sm ${
                            winnerId === dispute.challenger_id
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white/5 text-slate-400'
                          }`}
                        >
                          {dispute.challenger.full_name}
                        </button>
                        <button
                          onClick={() => setWinnerId(dispute.defender_id)}
                          className={`p-3 rounded-xl font-bold text-sm ${
                            winnerId === dispute.defender_id
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white/5 text-slate-400'
                          }`}
                        >
                          {dispute.defender.full_name}
                        </button>
                      </div>
                    </div>

                    {/* Score Input */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-black mb-2">
                          {dispute.challenger.full_name}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setChallengerScore(Math.max(0, challengerScore - 1))}
                            className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-2xl font-black w-10 text-center">{challengerScore}</span>
                          <button
                            onClick={() => setChallengerScore(Math.min(dispute.race_to, challengerScore + 1))}
                            className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase font-black mb-2">
                          {dispute.defender.full_name}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setDefenderScore(Math.max(0, defenderScore - 1))}
                            className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-2xl font-black w-10 text-center">{defenderScore}</span>
                          <button
                            onClick={() => setDefenderScore(Math.min(dispute.race_to, defenderScore + 1))}
                            className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <button
                        onClick={() => setResolvingId(null)}
                        className="flex-1 bg-white/5 py-3 rounded-xl font-bold text-sm"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleResolve(dispute.id)}
                        disabled={isSubmitting || !winnerId}
                        className="flex-1 bg-emerald-500 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        {isSubmitting ? 'Resolving...' : 'Confirm Resolution'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => startResolving(dispute)}
                    className="w-full bg-emerald-500/20 border border-emerald-500/30 py-3 rounded-xl font-bold text-sm text-emerald-500 flex items-center justify-center gap-2"
                  >
                    <Trophy className="w-4 h-4" />
                    Resolve Dispute
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
