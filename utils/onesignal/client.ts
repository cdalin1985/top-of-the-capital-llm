'use client'
import OneSignal from 'react-onesignal'

let initialized = false

export async function initOneSignal(userId?: string) {
  if (initialized || typeof window === 'undefined') return

  const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID
  if (!appId || appId === 'placeholder') {
    console.warn('OneSignal App ID not configured')
    return
  }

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
    console.error('OneSignal initialization failed:', error)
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
