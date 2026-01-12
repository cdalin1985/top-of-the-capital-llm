import { describe, it, expect } from 'vitest'
import { canChallenge } from '@/utils/league/challenge-rules'
import { Profile, LeagueSettings } from '@/types/database'

describe('Challenge Rules Logic', () => {
  const mockSettings: LeagueSettings = {
    id: '1',
    season_start: '2024-01-01',
    season_end: '2024-12-31',
    challenge_range: 3,
    max_active_challenges: 1,
    auto_forfeit_hours: 48,
    is_active: true,
    created_at: '',
    updated_at: ''
  }

  const baseProfile = {
    email: 'test@test.com',
    full_name: 'Test',
    created_at: '',
    updated_at: '',
    is_admin: false,
    phone: null,
    avatar_url: null,
    games_played: 0,
    games_won: 0,
    games_lost: 0
  } as Profile

  it('should not allow challenging yourself', async () => {
    const p1 = { ...baseProfile, id: 'user1', ladder_rank: 10 }
    const result = await canChallenge(p1, p1, mockSettings)
    expect(result.allowed).toBe(false)
    expect(result.reason).toContain("yourself")
  })

  it('should not allow if challenger has no rank', async () => {
    const p1 = { ...baseProfile, id: 'user1', ladder_rank: null }
    const p2 = { ...baseProfile, id: 'user2', ladder_rank: 5 }
    const result = await canChallenge(p1, p2, mockSettings)
    expect(result.allowed).toBe(false)
    expect(result.reason).toContain("don't have a ladder rank")
  })

  it('should allow challenging within range', async () => {
    const p1 = { ...baseProfile, id: 'user1', ladder_rank: 10 }
    const p2 = { ...baseProfile, id: 'user2', ladder_rank: 8 } // diff 2, range 3
    const result = await canChallenge(p1, p2, mockSettings)
    expect(result.allowed).toBe(true)
  })

  it('should not allow challenging outside range', async () => {
    const p1 = { ...baseProfile, id: 'user1', ladder_rank: 10 }
    const p2 = { ...baseProfile, id: 'user2', ladder_rank: 5 } // diff 5, range 3
    const result = await canChallenge(p1, p2, mockSettings)
    expect(result.allowed).toBe(false)
    expect(result.reason).toContain("within 3 ranks")
  })
})
