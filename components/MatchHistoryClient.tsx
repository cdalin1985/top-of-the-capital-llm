'use client'
import { useState, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { ArrowLeft, Trophy, X, Filter, Clock, ChevronDown } from 'lucide-react'

interface Match {
  id: string
  challenger_id: string
  defender_id: string
  winner_id: string | null
  score_challenger: number | null
  score_defender: number | null
  discipline: string
  race_to: number
  is_forfeit: boolean
  updated_at: string
}

interface Profile {
  id: string
  full_name: string
}

interface MatchHistoryClientProps {
  matches: Match[]
  profiles: Profile[]
  currentUserId: string
}

type DisciplineFilter = 'all' | '8ball' | '9ball' | '10ball'
type ResultFilter = 'all' | 'wins' | 'losses' | 'forfeits'

const ITEMS_PER_PAGE = 10

export default function MatchHistoryClient({ matches, profiles, currentUserId }: MatchHistoryClientProps) {
  const [disciplineFilter, setDisciplineFilter] = useState<DisciplineFilter>('all')
  const [resultFilter, setResultFilter] = useState<ResultFilter>('all')
  const [showFilters, setShowFilters] = useState(false)
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE)

  const getOpponent = (match: Match) => {
    const opponentId = match.challenger_id === currentUserId ? match.defender_id : match.challenger_id
    return profiles.find(p => p.id === opponentId)
  }

  const isWin = useCallback((match: Match) => match.winner_id === currentUserId, [currentUserId])
  const isForfeit = useCallback((match: Match) => match.is_forfeit, [])

  const getScore = (match: Match) => {
    if (match.score_challenger === null || match.score_defender === null) {
      return 'Forfeit'
    }
    if (match.challenger_id === currentUserId) {
      return `${match.score_challenger} - ${match.score_defender}`
    }
    return `${match.score_defender} - ${match.score_challenger}`
  }

  // Filter matches
  const filteredMatches = useMemo(() => {
    return matches.filter(match => {
      // Discipline filter
      if (disciplineFilter !== 'all' && match.discipline !== disciplineFilter) {
        return false
      }

      // Result filter
      if (resultFilter === 'wins' && !isWin(match)) return false
      if (resultFilter === 'losses' && isWin(match)) return false
      if (resultFilter === 'forfeits' && !isForfeit(match)) return false

      return true
    })
  }, [matches, disciplineFilter, resultFilter, isWin, isForfeit])

  // Calculate stats from filtered matches
  const stats = useMemo(() => {
    const wins = filteredMatches.filter(m => isWin(m)).length
    const losses = filteredMatches.filter(m => !isWin(m)).length
    const forfeits = filteredMatches.filter(m => isForfeit(m)).length
    const total = filteredMatches.length
    const winPct = total > 0 ? Math.round((wins / total) * 100) : 0

    return { wins, losses, forfeits, total, winPct }
  }, [filteredMatches, isWin, isForfeit])

  // Paginated matches
  const visibleMatches = filteredMatches.slice(0, visibleCount)
  const hasMore = visibleCount < filteredMatches.length

  const loadMore = () => {
    setVisibleCount(prev => prev + ITEMS_PER_PAGE)
  }

  const resetFilters = () => {
    setDisciplineFilter('all')
    setResultFilter('all')
    setVisibleCount(ITEMS_PER_PAGE)
  }

  const hasActiveFilters = disciplineFilter !== 'all' || resultFilter !== 'all'

  return (
    <div className="min-h-screen bg-[#06080f] text-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#06080f]/80 px-6 py-4 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="rounded-full p-2 hover:bg-white/5">
              <ArrowLeft size={20} className="text-white" />
            </Link>
            <h1 className="text-lg font-black uppercase">Match History</h1>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded-xl transition-colors ${
              hasActiveFilters ? 'bg-emerald-500/20 text-emerald-500' : 'bg-white/5 hover:bg-white/10'
            }`}
          >
            <Filter size={20} />
          </button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-[#121721] rounded-2xl border border-white/5 space-y-4">
            {/* Discipline Filter */}
            <div>
              <label className="text-[10px] text-slate-500 uppercase font-black block mb-2">Discipline</label>
              <div className="flex gap-2 flex-wrap">
                {(['all', '8ball', '9ball', '10ball'] as DisciplineFilter[]).map(d => (
                  <button
                    key={d}
                    onClick={() => { setDisciplineFilter(d); setVisibleCount(ITEMS_PER_PAGE) }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${
                      disciplineFilter === d
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {d === 'all' ? 'All' : d}
                  </button>
                ))}
              </div>
            </div>

            {/* Result Filter */}
            <div>
              <label className="text-[10px] text-slate-500 uppercase font-black block mb-2">Result</label>
              <div className="flex gap-2 flex-wrap">
                {(['all', 'wins', 'losses', 'forfeits'] as ResultFilter[]).map(r => (
                  <button
                    key={r}
                    onClick={() => { setResultFilter(r); setVisibleCount(ITEMS_PER_PAGE) }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors ${
                      resultFilter === r
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-xs text-slate-500 hover:text-slate-400 underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </header>

      <main className="p-6">
        {/* Stats Summary */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="bg-[#121721] p-3 rounded-xl text-center">
            <p className="text-2xl font-black text-white">{stats.total}</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Played</p>
          </div>
          <div className="bg-[#121721] p-3 rounded-xl text-center">
            <p className="text-2xl font-black text-emerald-500">{stats.wins}</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Wins</p>
          </div>
          <div className="bg-[#121721] p-3 rounded-xl text-center">
            <p className="text-2xl font-black text-red-400">{stats.losses}</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Losses</p>
          </div>
          <div className="bg-[#121721] p-3 rounded-xl text-center">
            <p className="text-2xl font-black text-amber-500">{stats.winPct}%</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Win %</p>
          </div>
        </div>

        {filteredMatches.length === 0 ? (
          <div className="text-center py-20">
            {hasActiveFilters ? (
              <>
                <p className="text-slate-500 text-sm">No matches found with these filters</p>
                <button
                  onClick={resetFilters}
                  className="text-emerald-500 text-sm font-bold mt-2 inline-block"
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <p className="text-slate-500 text-sm">No matches played yet</p>
                <Link href="/dashboard" className="text-emerald-500 text-sm font-bold mt-2 inline-block">
                  Challenge someone!
                </Link>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleMatches.map((match) => {
              const opponent = getOpponent(match)
              const won = isWin(match)
              const forfeit = isForfeit(match)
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
                        {forfeit ? (
                          <Clock className="w-5 h-5 text-orange-500" />
                        ) : won ? (
                          <Trophy className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <X className="w-5 h-5 text-red-400" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-sm">
                          {won ? 'Won' : 'Lost'} vs {opponent?.full_name || 'Unknown'}
                          {forfeit && <span className="text-orange-500 ml-1">(Forfeit)</span>}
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

            {/* Load More Button */}
            {hasMore && (
              <button
                onClick={loadMore}
                className="w-full py-4 bg-white/5 hover:bg-white/10 rounded-2xl text-sm font-bold text-slate-400 flex items-center justify-center gap-2 transition-colors"
              >
                <ChevronDown size={16} />
                Load more ({filteredMatches.length - visibleCount} remaining)
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
