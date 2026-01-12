'use client'
import { useState, useMemo } from 'react'
import Link from 'next/link'
import { ArrowLeft, Crown, Search, ChevronUp, ChevronDown, Flame } from 'lucide-react'

interface Standing {
  id: string
  full_name: string
  avatar_url?: string
  fargo_rating: number
  ladder_rank: number | null
  games_played: number
  wins: number
  losses: number
  win_percentage: number
}

interface StandingsClientProps {
  standings: Standing[]
  streaks: Record<string, number> // playerId -> streak (positive = win streak, negative = loss streak)
}

type SortField = 'rank' | 'wins' | 'fargo' | 'winPct'
type SortDirection = 'asc' | 'desc'

interface SortButtonProps {
  field: SortField
  label: string
  activeField: SortField
  direction: SortDirection
  onClick: (field: SortField) => void
}

const SortButton = ({ field, label, activeField, direction, onClick }: SortButtonProps) => {
  const isActive = activeField === field
  return (
    <button
      onClick={() => onClick(field)}
      className={`flex items-center gap-1 text-[10px] uppercase font-black transition-colors ${
        isActive ? 'text-emerald-500' : 'text-slate-500 hover:text-slate-400'
      }`}
    >
      {label}
      {isActive && (
        direction === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
      )}
    </button>
  )
}

export default function StandingsClient({ standings, streaks }: StandingsClientProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('rank')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      // Default directions: rank asc, others desc
      setSortDirection(field === 'rank' ? 'asc' : 'desc')
    }
  }

  const filteredAndSortedStandings = useMemo(() => {
    let result = [...standings]

    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(p => p.full_name.toLowerCase().includes(query))
    }

    // Sort
    result.sort((a, b) => {
      let comparison = 0
      switch (sortField) {
        case 'rank':
          // Handle null ranks (put at end)
          if (a.ladder_rank === null && b.ladder_rank === null) comparison = 0
          else if (a.ladder_rank === null) comparison = 1
          else if (b.ladder_rank === null) comparison = -1
          else comparison = a.ladder_rank - b.ladder_rank
          break
        case 'wins':
          comparison = (b.wins || 0) - (a.wins || 0)
          break
        case 'fargo':
          comparison = (b.fargo_rating || 0) - (a.fargo_rating || 0)
          break
        case 'winPct':
          comparison = (b.win_percentage || 0) - (a.win_percentage || 0)
          break
      }
      return sortDirection === 'asc' ? comparison : -comparison
    })

    return result
  }, [standings, searchQuery, sortField, sortDirection])

  return (
    <div className="min-h-screen bg-[#06080f] text-white">
      <header className="sticky top-0 z-10 bg-[#06080f]/80 px-6 py-4 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-4 mb-4">
          <Link href="/dashboard" className="rounded-full p-2 hover:bg-white/5">
            <ArrowLeft size={20} className="text-white" />
          </Link>
          <h1 className="text-lg font-black uppercase">Leaderboard</h1>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search players..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#121721] border border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-sm placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/50"
          />
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-4 mt-3">
          <span className="text-[10px] text-slate-600 uppercase font-black">Sort by:</span>
          <SortButton field="rank" label="Rank" activeField={sortField} direction={sortDirection} onClick={handleSort} />
          <SortButton field="wins" label="Wins" activeField={sortField} direction={sortDirection} onClick={handleSort} />
          <SortButton field="fargo" label="Fargo" activeField={sortField} direction={sortDirection} onClick={handleSort} />
          <SortButton field="winPct" label="Win %" activeField={sortField} direction={sortDirection} onClick={handleSort} />
        </div>
      </header>

      <main className="p-4">
        {filteredAndSortedStandings.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-500 text-sm">No players found</p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-emerald-500 text-sm font-bold mt-2"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredAndSortedStandings.map((player) => {
              const displayRank = player.ladder_rank
              const streak = streaks[player.id] || 0
              const isHotStreak = streak >= 3
              const isColdStreak = streak <= -3

              return (
                <div
                  key={player.id}
                  className={`bg-[#121721] p-4 rounded-2xl border flex items-center gap-4 ${
                    displayRank === 1 ? 'border-yellow-500/50' :
                    isHotStreak ? 'border-orange-500/30' :
                    'border-white/5'
                  }`}
                >
                  {/* Rank */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black ${
                    displayRank === 1 ? 'bg-yellow-500/20 text-yellow-500' :
                    displayRank === 2 ? 'bg-slate-400/20 text-slate-400' :
                    displayRank === 3 ? 'bg-amber-600/20 text-amber-600' :
                    'bg-white/5 text-slate-500'
                  }`}>
                    {displayRank === 1 ? <Crown className="w-5 h-5" /> : displayRank || '-'}
                  </div>

                  {/* Player Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm truncate">{player.full_name}</p>
                      {isHotStreak && (
                        <div className="flex items-center gap-1 bg-orange-500/20 text-orange-500 px-2 py-0.5 rounded-full">
                          <Flame size={12} />
                          <span className="text-[10px] font-black">{streak}W</span>
                        </div>
                      )}
                      {isColdStreak && (
                        <div className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">
                          <span className="text-[10px] font-black">{Math.abs(streak)}L</span>
                        </div>
                      )}
                    </div>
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
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
