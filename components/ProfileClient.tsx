'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Trophy, Target, TrendingUp, Award, Edit2, X, Check, Users, ChevronRight } from 'lucide-react'
import { updateProfile } from '@/app/actions/profile'

interface Profile {
  id: string
  full_name: string
  email: string
  ladder_rank: number | null
  fargo_rating: number
}

interface LeagueStanding {
  wins: number
  losses: number
  win_percentage: number
  games_played: number
}

interface HeadToHead {
  odlayerId: string
  opponentName: string
  wins: number
  losses: number
  total: number
}

interface RankHistory {
  ladder_rank: number
  recorded_at: string
}

interface ProfileClientProps {
  profile: Profile
  standing: LeagueStanding | null
  headToHead: HeadToHead[]
  rankHistory: RankHistory[]
  currentStreak: number
}

export default function ProfileClient({
  profile,
  standing,
  headToHead,
  rankHistory,
  currentStreak
}: ProfileClientProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState(profile.full_name)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    if (editName.trim() === profile.full_name) {
      setIsEditing(false)
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      await updateProfile(editName)
      setIsEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setEditName(profile.full_name)
    setIsEditing(false)
    setError(null)
  }

  // Calculate rank change from history
  const rankChange = rankHistory.length >= 2
    ? rankHistory[0].ladder_rank - rankHistory[rankHistory.length - 1].ladder_rank
    : 0

  return (
    <div className="min-h-screen bg-[#06080f] text-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#06080f]/80 px-6 py-4 backdrop-blur-md border-b border-white/5">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="rounded-full p-2 hover:bg-white/5">
            <ArrowLeft size={20} className="text-white" />
          </Link>
          <h1 className="text-lg font-black uppercase">My Profile</h1>
        </div>
      </header>

      <main className="p-6">
        {/* Profile Card */}
        <div className="bg-[#121721] rounded-[2rem] p-8 border border-white/5 mb-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <span className="text-3xl font-black text-emerald-500">
                  {profile.full_name?.charAt(0) || '?'}
                </span>
              </div>
              <div>
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xl font-bold focus:outline-none focus:border-emerald-500"
                      autoFocus
                    />
                    {error && <p className="text-red-400 text-xs">{error}</p>}
                    <div className="flex gap-2">
                      <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="p-2 bg-emerald-500/20 rounded-lg text-emerald-500 hover:bg-emerald-500/30 disabled:opacity-50"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        onClick={handleCancel}
                        disabled={isSaving}
                        className="p-2 bg-white/5 rounded-lg text-slate-400 hover:bg-white/10"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="text-2xl font-black">{profile.full_name}</h2>
                    <p className="text-slate-500 text-sm">{profile.email}</p>
                  </>
                )}
              </div>
            </div>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="p-2 bg-white/5 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
              >
                <Edit2 size={16} />
              </button>
            )}
          </div>

          {/* Rank Badge */}
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Award className="w-8 h-8 text-emerald-500" />
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-black">Current Rank</p>
                <p className="text-2xl font-black text-emerald-500">#{profile.ladder_rank || '—'}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase font-black">Fargo Rating</p>
              <p className="text-2xl font-black">{profile.fargo_rating || '—'}</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-4">Season Stats</h3>
        <div className="grid grid-cols-4 gap-3 mb-8">
          <div className="bg-[#121721] p-4 rounded-2xl border border-white/5 text-center">
            <Trophy className="w-5 h-5 text-emerald-500 mx-auto mb-2" />
            <p className="text-2xl font-black">{standing?.wins || 0}</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Wins</p>
          </div>
          <div className="bg-[#121721] p-4 rounded-2xl border border-white/5 text-center">
            <Target className="w-5 h-5 text-red-400 mx-auto mb-2" />
            <p className="text-2xl font-black">{standing?.losses || 0}</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Losses</p>
          </div>
          <div className="bg-[#121721] p-4 rounded-2xl border border-white/5 text-center">
            <TrendingUp className="w-5 h-5 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-black">{standing?.win_percentage || 0}%</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Win Rate</p>
          </div>
          <div className="bg-[#121721] p-4 rounded-2xl border border-white/5 text-center">
            <div className={`w-5 h-5 mx-auto mb-2 rounded-full flex items-center justify-center text-xs font-black ${
              currentStreak > 0 ? 'bg-emerald-500/20 text-emerald-500' :
              currentStreak < 0 ? 'bg-red-500/20 text-red-400' :
              'bg-white/5 text-slate-500'
            }`}>
              {currentStreak > 0 ? 'W' : currentStreak < 0 ? 'L' : '—'}
            </div>
            <p className="text-2xl font-black">{Math.abs(currentStreak)}</p>
            <p className="text-[10px] text-slate-500 uppercase font-black">Streak</p>
          </div>
        </div>

        {/* Rank Progression */}
        {rankHistory.length > 1 && (
          <>
            <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-4">Rank Progression</h3>
            <div className="bg-[#121721] p-4 rounded-2xl border border-white/5 mb-8">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-slate-400">Recent Changes</span>
                <span className={`text-sm font-bold ${
                  rankChange > 0 ? 'text-emerald-500' : rankChange < 0 ? 'text-red-400' : 'text-slate-500'
                }`}>
                  {rankChange > 0 ? `↑ ${rankChange} positions` : rankChange < 0 ? `↓ ${Math.abs(rankChange)} positions` : 'No change'}
                </span>
              </div>
              {/* Simple visual representation */}
              <div className="flex items-end gap-1 h-16">
                {rankHistory.slice(-10).map((entry, idx) => {
                  // Invert for display (lower rank = taller bar)
                  const maxRank = Math.max(...rankHistory.map(r => r.ladder_rank))
                  const height = ((maxRank - entry.ladder_rank + 1) / maxRank) * 100
                  return (
                    <div
                      key={idx}
                      className="flex-1 bg-emerald-500/30 rounded-t transition-all hover:bg-emerald-500/50"
                      style={{ height: `${Math.max(height, 10)}%` }}
                      title={`Rank #${entry.ladder_rank}`}
                    />
                  )
                })}
              </div>
              <div className="flex justify-between mt-2 text-[10px] text-slate-600">
                <span>Older</span>
                <span>Recent</span>
              </div>
            </div>
          </>
        )}

        {/* Head to Head */}
        {headToHead.length > 0 && (
          <>
            <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-4">Head to Head</h3>
            <div className="space-y-2 mb-8">
              {headToHead.map((h2h) => {
                const winRate = Math.round((h2h.wins / h2h.total) * 100)
                return (
                  <div
                    key={h2h.odlayerId}
                    className="bg-[#121721] p-4 rounded-2xl border border-white/5 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <Users size={16} className="text-slate-500" />
                      <div>
                        <p className="font-bold text-sm">{h2h.opponentName}</p>
                        <p className="text-[10px] text-slate-500">{h2h.total} matches</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-black ${winRate >= 50 ? 'text-emerald-500' : 'text-red-400'}`}>
                        {h2h.wins}-{h2h.losses}
                      </p>
                      <p className="text-[10px] text-slate-500">{winRate}% win</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* Quick Links */}
        <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-4">Quick Links</h3>
        <div className="space-y-3">
          <Link
            href="/standings"
            className="flex items-center justify-between bg-[#121721] p-4 rounded-2xl border border-white/5 hover:border-emerald-500/30 transition-all"
          >
            <div>
              <p className="font-bold">View Leaderboard</p>
              <p className="text-[10px] text-slate-500 uppercase">See where you rank</p>
            </div>
            <ChevronRight size={20} className="text-slate-500" />
          </Link>
          <Link
            href="/history"
            className="flex items-center justify-between bg-[#121721] p-4 rounded-2xl border border-white/5 hover:border-emerald-500/30 transition-all"
          >
            <div>
              <p className="font-bold">Match History</p>
              <p className="text-[10px] text-slate-500 uppercase">View all your matches</p>
            </div>
            <ChevronRight size={20} className="text-slate-500" />
          </Link>
        </div>
      </main>
    </div>
  )
}
