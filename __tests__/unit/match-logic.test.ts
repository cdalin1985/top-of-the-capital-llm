import { describe, it, expect, vi, beforeEach } from 'vitest'
import { submitMatchResult } from '@/app/actions/matches'

// Mocks
const mockRevalidatePath = vi.fn()
const mockCreateClient = vi.fn()

vi.mock('next/cache', () => ({
  revalidatePath: (...args: string[]) => mockRevalidatePath(...args)
}))

vi.mock('@/utils/supabase/server', () => ({
  createClient: () => mockCreateClient()
}))

vi.mock('@/app/actions/notifications', () => ({
  createNotification: vi.fn(),
  notifyMatchCompleted: vi.fn(),
  notifyRankChanged: vi.fn()
}))

describe('submitMatchResult Logic', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockSupabase: any

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Setup basic mock chain for Supabase
    mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'challenger-123' } } })
      },
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn(),
      update: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis()
    }
    mockCreateClient.mockResolvedValue(mockSupabase)
  })

  it('should handle first submission correctly (wait for opponent)', async () => {
    // Setup match state: pending, no previous results
    const mockMatch = {
      id: 'match-1',
      challenger_id: 'challenger-123',
      defender_id: 'defender-456',
      challenger_result: null,
      defender_result: null
    }

    mockSupabase.single.mockResolvedValueOnce({ data: mockMatch })
    
    // Call action
    const result = await submitMatchResult('match-1', 'challenger-123', 5, 3)

    // Verify
    expect(result).toEqual({ status: 'pending', message: 'Waiting for opponent to confirm result' })
    expect(mockSupabase.update).toHaveBeenCalledWith(expect.objectContaining({
      challenger_result: expect.objectContaining({ winner_id: 'challenger-123' }),
      status: 'pending_verification'
    }))
  })

  it('should detect disputes when scores do not match', async () => {
    // Setup match state: Defender has already submitted different score
    const mockMatch = {
      id: 'match-1',
      challenger_id: 'challenger-123',
      defender_id: 'defender-456',
      challenger_result: null,
      defender_result: {
        winner_id: 'defender-456', // They say they won
        score_challenger: 4,
        score_defender: 5
      }
    }

    // Admin fetch mock for notifications
    mockSupabase.select.mockImplementationOnce(() => mockSupabase) // match select
    mockSupabase.eq.mockImplementationOnce(() => mockSupabase)     // match eq
    mockSupabase.single.mockResolvedValueOnce({ data: mockMatch }) // match fetch

    mockSupabase.select.mockImplementationOnce(() => ({
      eq: vi.fn().mockResolvedValue({ data: [{ id: 'admin-1' }] })
    })) // admin select + eq
    
    // Call action (Challenger says they won 5-3)
    const result = await submitMatchResult('match-1', 'challenger-123', 5, 3)

    // Verify
    expect(result.status).toBe('disputed')
    expect(mockSupabase.update).toHaveBeenCalledWith(expect.objectContaining({
      status: 'disputed'
    }))
  })

  it('should complete match when scores match', async () => {
     // Setup match state: Defender submitted same score
     const mockMatch = {
      id: 'match-1',
      challenger_id: 'challenger-123',
      defender_id: 'defender-456',
      challenger_result: null,
      defender_result: {
        winner_id: 'challenger-123',
        score_challenger: 5,
        score_defender: 3
      }
    }

    mockSupabase.single
        .mockResolvedValueOnce({ data: mockMatch }) // 1. fetch match
        .mockResolvedValueOnce({ data: mockMatch }) // 2. completeMatch -> fetch match again

    // Mock participants for rank update logic in completeMatch
    mockSupabase.in.mockReturnValue({
        select: vi.fn().mockResolvedValue({ data: [
            { id: 'challenger-123', full_name: 'C', ladder_rank: 2 },
            { id: 'defender-456', full_name: 'D', ladder_rank: 1 }
        ]})
    })

    const result = await submitMatchResult('match-1', 'challenger-123', 5, 3)

    expect(result.status).toBe('completed')
    expect(mockSupabase.update).toHaveBeenCalledWith(expect.objectContaining({
      status: 'completed',
      winner_id: 'challenger-123'
    }))
  })
})
