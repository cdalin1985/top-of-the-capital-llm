'use client'
import { useEffect } from 'react'
import { initOneSignal } from '@/utils/onesignal/client'

export default function OneSignalProvider({ userId }: { userId?: string }) {
  useEffect(() => {
    initOneSignal(userId)
  }, [userId])

  return null
}
