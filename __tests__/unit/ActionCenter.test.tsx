import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ActionCenter from '@/components/ActionCenter'
import type { Match } from '@/types/database'

// Mock Lucide icons to avoid rendering issues in tests
vi.mock('lucide-react', () => ({
  Trophy: () => <div data-testid="icon-trophy" />,
  Clock: () => <div data-testid="icon-clock" />,
  AlertCircle: () => <div data-testid="icon-alert" />,
  Calendar: () => <div data-testid="icon-calendar" />,
  ArrowRight: () => <div data-testid="icon-arrow-right" />,
  Zap: () => <div data-testid="icon-zap" />,
  CheckCircle2: () => <div data-testid="icon-check" />,
  Swords: () => <div data-testid="icon-swords" />,
}))

const mockUser = {
  id: 'user-1',
  full_name: 'Hero Player',
  ladder_rank: 10
}

const mockProfiles = [
  mockUser,
  { id: 'user-2', full_name: 'Rival One', ladder_rank: 5 },
  { id: 'user-3', full_name: 'Rival Two', ladder_rank: 15 }
]

describe('ActionCenter', () => {
  it('renders "All Caught Up" when no matches exist', () => {
    render(
      <ActionCenter 
        currentUser={mockUser} 
        matches={[]} 
        profiles={mockProfiles}
        onOpenSchedule={() => {}}
        onOpenResult={() => {}}
        onOpenLive={() => {}}
      />
    )
    expect(screen.getByText('All Caught Up')).toBeDefined()
  })

  it('renders a Pending Challenge card', () => {
    const matches: Match[] = [{
      id: 'm1',
      challenger_id: 'user-2',
      defender_id: 'user-1', // I am the defender
      status: 'challenged',
      discipline: '8ball',
      race_to: 5,
      is_forfeit: false,
      is_live: false,
      current_score_challenger: 0,
      current_score_defender: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }]

    render(
      <ActionCenter 
        currentUser={mockUser} 
        matches={matches} 
        profiles={mockProfiles}
        onOpenSchedule={() => {}}
        onOpenResult={() => {}}
        onOpenLive={() => {}}
      />
    )
    
    expect(screen.getByText('New Challenge')).toBeDefined()
    expect(screen.getByText('Rival One')).toBeDefined()
  })

  it('renders a Live Match card', () => {
    const matches: Match[] = [{
      id: 'm2',
      challenger_id: 'user-1', // I am playing
      defender_id: 'user-3',
      status: 'in_progress',
      discipline: '9ball',
      race_to: 7,
      is_forfeit: false,
      is_live: true,
      current_score_challenger: 2,
      current_score_defender: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }]

    render(
      <ActionCenter 
        currentUser={mockUser} 
        matches={matches} 
        profiles={mockProfiles}
        onOpenSchedule={() => {}}
        onOpenResult={() => {}}
        onOpenLive={() => {}}
      />
    )
    
    expect(screen.getByText('Match in Progress')).toBeDefined()
    expect(screen.getByText('vs Rival Two')).toBeDefined()
  })

  it('renders a Verify Result card when opponent submitted', () => {
    const matches: Match[] = [{
      id: 'm3',
      challenger_id: 'user-2', // Challenger is Rival One
      defender_id: 'user-1', // I am defender
      status: 'pending_verification',
      discipline: '10ball',
      race_to: 5,
      challenger_result: { winner_id: 'user-2', score_challenger: 5, score_defender: 3 },
      defender_result: null, // I haven't submitted yet
      is_forfeit: false,
      is_live: false,
      current_score_challenger: 5,
      current_score_defender: 3,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }]

    render(
      <ActionCenter 
        currentUser={mockUser} 
        matches={matches} 
        profiles={mockProfiles}
        onOpenSchedule={() => {}}
        onOpenResult={() => {}}
        onOpenLive={() => {}}
      />
    )
    
    expect(screen.getByText('Verify Result')).toBeDefined()
    expect(screen.getByText('Opponent submitted score')).toBeDefined()
  })
})
