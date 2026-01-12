'use client'
import { useState } from 'react'
import { X, Zap } from 'lucide-react'
import { createChallenge } from '@/app/actions/matches'

interface Player {
  id: string
  full_name: string
  ladder_rank: number | null
  fargo_rating: number
}

interface ChallengeDrawerProps {
  selectedPlayer: Player | null
  onClose: () => void
}

export default function ChallengeDrawer({ selectedPlayer, onClose }: ChallengeDrawerProps) {
  const [discipline, setDiscipline] = useState('8ball')
  const [raceTo, setRaceTo] = useState(5)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const disciplines = [
    { value: '8ball', label: '8-Ball' },
    { value: '9ball', label: '9-Ball' },
    { value: '10ball', label: '10-Ball' },
  ]

  const raceOptions = [5, 7, 9]

  const handleSend = async () => {
    if (!selectedPlayer) return
    setIsSubmitting(true)
    try {
      await createChallenge(selectedPlayer.id, discipline, raceTo)
      onClose()
    } catch (error) {
      console.error('Failed to send challenge:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-[#06080f] rounded-t-[3rem] p-8 border-t border-emerald-500/30 animate-scale-in origin-bottom">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black uppercase italic">Challenge</h2>
          <button onClick={onClose} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Opponent Info */}
        <div className="bg-white/5 p-4 rounded-2xl border border-white/5 mb-6">
          <p className="text-[10px] text-slate-500 uppercase font-black mb-1">Challenging</p>
          <p className="font-bold text-lg">{selectedPlayer?.full_name}</p>
          <p className="text-[10px] text-slate-500 uppercase font-black">
            Rank #{selectedPlayer?.ladder_rank} • Fargo {selectedPlayer?.fargo_rating}
          </p>
        </div>

        {/* Discipline Selection */}
        <div className="mb-6">
          <p className="text-[10px] text-slate-500 uppercase font-black mb-3">Game Type</p>
          <div className="grid grid-cols-3 gap-2">
            {disciplines.map((d) => (
              <button
                key={d.value}
                onClick={() => setDiscipline(d.value)}
                className={`p-3 rounded-xl text-sm font-bold transition-all active:scale-95 ${
                  discipline === d.value
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-900/20'
                    : 'bg-white/5 text-slate-400 border border-white/5 hover:bg-white/10'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Race To Selection */}
        <div className="mb-8">
          <p className="text-[10px] text-slate-500 uppercase font-black mb-3">Race To</p>
          <div className="grid grid-cols-3 gap-2">
            {raceOptions.map((r) => (
              <button
                key={r}
                onClick={() => setRaceTo(r)}
                className={`p-3 rounded-xl text-lg font-black transition-all active:scale-95 ${
                  raceTo === r
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-900/20'
                    : 'bg-white/5 text-slate-400 border border-white/5 hover:bg-white/10'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Send Button */}
        <button
          onClick={handleSend}
          disabled={isSubmitting}
          className="w-full bg-emerald-600 hover:bg-emerald-500 py-5 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-50 transition-all active:scale-95 shadow-[0_0_30px_rgba(16,185,129,0.2)]"
        >
          <Zap className="w-5 h-5 fill-white" />
          {isSubmitting ? 'Sending...' : 'Send Challenge'}
        </button>
      </div>
    </div>
  )
}
