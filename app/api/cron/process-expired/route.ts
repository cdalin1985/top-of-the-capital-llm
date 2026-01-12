import { processExpiredChallenges } from '@/app/actions/matches'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const result = await processExpiredChallenges()
    return NextResponse.json({ success: true, ...result })
  } catch (error) {
    console.error('Cron job failed:', error)
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 })
  }
}
