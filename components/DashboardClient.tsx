'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Zap, User, Crown } from 'lucide-react'
import ActionCenter from './ActionCenter'
import ChallengeDrawer from './ChallengeDrawer'
import ResultDrawer from './ResultDrawer'
import ScheduleDrawer from './ScheduleDrawer'
import NotificationCenter from './NotificationCenter'
import OneSignalProvider from './OneSignalProvider'
import { signOut } from '@/app/actions/auth'
import { declineChallenge } from '@/app/actions/matches'
import { useRouter } from 'next/navigation'
import type { Match, Profile, MatchResult } from '@/types/database'

interface DashboardProfile extends Profile {
  wins?: number
  losses?: number
}

interface Venue {
  id: string
  name: string
  address: string
}

interface DashboardClientProps {
  profiles: DashboardProfile[]
  currentUser: DashboardProfile
  initialMatches: Match[]
  venues: Venue[]
  challengeRange?: number
}

export default function DashboardClient({ profiles, currentUser, initialMatches, venues, challengeRange = 5 }: DashboardClientProps) {
  const router = useRouter()
  const [selectedRival, setSelectedRival] = useState<DashboardProfile | null>(null)
  const [activeMatch, setActiveMatch] = useState<Match | null>(null)
  const [pendingChallenge, setPendingChallenge] = useState<Match | null>(null)

  const handleDecline = async (matchId: string) => {
    await declineChallenge(matchId)
    setPendingChallenge(null)
  }

  // Check if a player is within challenge range (±5 ranks)
  const canChallenge = (player: DashboardProfile) => {
    if (!currentUser || player.id === currentUser.id) return false
    if (currentUser.ladder_rank === 1) return true
    // Handle null rank (unranked players)
    if (player.ladder_rank === null || currentUser.ladder_rank === null) return false
    return Math.abs(player.ladder_rank - currentUser.ladder_rank) <= challengeRange
  }

  return (
    <div className="min-h-screen bg-[#06080f] text-white pb-24">
      <OneSignalProvider userId={currentUser?.id} />

      {/* Header */}
      <header className="sticky top-0 z-10 bg-[#06080f]/95 backdrop-blur-md border-b border-white/5 px-4 py-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl font-black italic uppercase tracking-tighter">Top of the <span className="text-emerald-500">Capital</span></h1>
            <p className="text-slate-500 font-bold text-[10px] uppercase tracking-[0.2em]">{currentUser?.full_name} • Rank #{currentUser?.ladder_rank}</p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationCenter userId={currentUser?.id} />
            {currentUser?.role === 'admin' && (
              <Link href="/admin" className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                Admin
              </Link>
            )}
            <Link href="/profile" className="p-2 bg-white/5 rounded-full">
              <User className="w-4 h-4 text-slate-400" />
            </Link>
            <button onClick={() => signOut()} className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Logout</button>
          </div>
        </div>
      </header>

      {/* Action Center - Dynamic To-Do List */}
      <ActionCenter
        currentUser={currentUser}
        matches={initialMatches}
        profiles={profiles}
        onOpenSchedule={setPendingChallenge}
        onOpenResult={setActiveMatch}
        onOpenLive={(id) => router.push(`/match/${id}/live`)}
      />

      {/* Main Standings List */}
      <div className="px-4 pt-4">
        <h2 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-3">League Standings</h2>
        {profiles.length === 0 ? (
          <div className="bg-[#121721] p-6 rounded-2xl border border-white/5 text-center">
            <p className="text-sm font-bold">No players yet</p>
            <p className="text-[10px] text-slate-500 uppercase font-black mt-2">
              Ask an admin to seed the ladder.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {profiles?.map((player, index) => {
              const isCurrentUser = player.id === currentUser?.id
              const challengeable = canChallenge(player)

              return (
                <div
                  key={player.id}
                  className={`bg-[#121721] p-4 rounded-2xl border flex items-center gap-3 transition-all duration-300 animate-fade-in-up delay-${Math.min(index * 75, 700)} ${
                    isCurrentUser ? 'border-emerald-500/50 bg-emerald-500/5' :
                    index === 0 ? 'border-yellow-500/30' : 'border-white/5 hover:bg-white/5'
                  }`}
                  style={{ animationFillMode: 'both' }}
                >
                  {/* Rank */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm ${
                    index === 0 ? 'bg-yellow-500/20 text-yellow-500' :
                    index === 1 ? 'bg-slate-400/20 text-slate-400' :
                    index === 2 ? 'bg-amber-600/20 text-amber-600' :
                    isCurrentUser ? 'bg-emerald-500/20 text-emerald-500' :
                    'bg-white/5 text-slate-500'
                  }`}>
                    {index === 0 ? <Crown className="w-5 h-5" /> : player.ladder_rank}
                  </div>

                  {/* Player Info */}
                  <div className="flex-1 min-w-0">
                    <p className={`font-bold text-sm truncate ${isCurrentUser ? 'text-emerald-500' : 'text-white'}`}>
                      {player.full_name} {isCurrentUser && '(You)'}
                    </p>
                    <p className="text-[10px] text-slate-500 uppercase font-black">
                      Fargo {player.fargo_rating}
                    </p>
                  </div>

                  {/* Challenge Button or Stats */}
                  {challengeable ? (
                    <button
                      onClick={() => setSelectedRival(player)}
                      className="bg-emerald-500 p-3 rounded-xl hover:bg-emerald-400 transition-all active:scale-95"
                    >
                      <Zap className="w-5 h-5 text-white fill-white" />
                    </button>
                  ) : !isCurrentUser ? (
                    <div className="text-right">
                      <p className="text-xs font-black text-slate-600">{player.wins || 0}-{player.losses || 0}</p>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Challenge Drawer for selected rival */}
      {selectedRival && (
        <ChallengeDrawer
          selectedPlayer={selectedRival}
          onClose={() => setSelectedRival(null)}
        />
      )}
      {activeMatch && (
        <ResultDrawer
          match={activeMatch}
          profiles={profiles}
          currentUserId={currentUser.id}
          onClose={() => setActiveMatch(null)}
        />
      )}
      {pendingChallenge && (
        <ScheduleDrawer
          match={pendingChallenge}
          profiles={profiles}
          venues={venues}
          onClose={() => setPendingChallenge(null)}
          onDecline={() => handleDecline(pendingChallenge.id)}
        />
      )}
    </div>
  )
}
