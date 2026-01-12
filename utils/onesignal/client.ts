'use client'
import OneSignal from 'react-onesignal'

let initialized = false
let initPromise: Promise<void> | null = null
let disabled = false

export async function initOneSignal(userId?: string) {
  if (typeof window === 'undefined' || disabled) return
  if (initialized) {
    if (userId) {
      try {
        await OneSignal.login(userId)
      } catch (error) {
        console.error('Failed to set OneSignal user ID:', error)
      }
    }
    return
  }

  if (!initPromise) {
    const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID
    if (!appId || appId === 'placeholder') {
      console.warn('OneSignal App ID not configured')
      disabled = true
      return
    }

    initPromise = (async () => {
      try {
        await OneSignal.init({
          appId,
          allowLocalhostAsSecureOrigin: true,
        })

        initialized = true

        // If user is logged in, set their external ID for targeted notifications
        if (userId) {
          await OneSignal.login(userId)
        }

        console.log('OneSignal initialized successfully')
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        const lower = message.toLowerCase()
        if (lower.includes('not configured for web push')) {
          disabled = true
          console.warn('OneSignal web push not configured; skipping initialization')
          return
        }
        if (lower.includes('already initialized')) {
          initialized = true
          return
        }
        console.error('OneSignal initialization failed:', error)
      }
    })()
  }

  await initPromise
  if (initialized && userId) {
    try {
      await OneSignal.login(userId)
    } catch (error) {
      console.error('Failed to set OneSignal user ID:', error)
    }
  }
}

export async function setOneSignalUserId(userId: string) {
  if (!initialized) return
  try {
    await OneSignal.login(userId)
  } catch (error) {
    console.error('Failed to set OneSignal user ID:', error)
  }
}

export async function removeOneSignalUserId() {
  if (!initialized) return
  try {
    await OneSignal.logout()
  } catch (error) {
    console.error('Failed to remove OneSignal user ID:', error)
  }
}

export async function promptForPushPermission() {
  if (!initialized) return false
  try {
    const permission = await OneSignal.Notifications.requestPermission()
    return permission
  } catch (error) {
    console.error('Failed to request push permission:', error)
    return false
  }
}
