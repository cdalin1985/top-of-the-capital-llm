const ONESIGNAL_APP_ID = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!
const ONESIGNAL_API_KEY = process.env.ONESIGNAL_API_KEY!

interface PushNotificationParams {
  userIds: string[]
  title: string
  body: string
  data?: Record<string, string>
  url?: string
}

export async function sendPushNotification({
  userIds,
  title,
  body,
  data,
  url,
}: PushNotificationParams): Promise<boolean> {
  if (!ONESIGNAL_APP_ID || ONESIGNAL_APP_ID === 'placeholder') {
    console.warn('OneSignal not configured, skipping push notification')
    return false
  }

  try {
    const notification: Record<string, unknown> = {
      app_id: ONESIGNAL_APP_ID,
      include_aliases: {
        external_id: userIds,
      },
      target_channel: 'push',
      headings: { en: title },
      contents: { en: body },
    }

    if (data) {
      notification.data = data
    }

    if (url) {
      notification.url = url
    }

    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${ONESIGNAL_API_KEY}`,
      },
      body: JSON.stringify(notification),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OneSignal API error: ${error}`)
    }

    console.log('Push notification sent successfully')
    return true
  } catch (error) {
    console.error('Failed to send push notification:', error)
    return false
  }
}

export async function sendPushToAll({
  title,
  body,
  data,
  url,
}: Omit<PushNotificationParams, 'userIds'>): Promise<boolean> {
  if (!ONESIGNAL_APP_ID || ONESIGNAL_APP_ID === 'placeholder') {
    console.warn('OneSignal not configured, skipping push notification')
    return false
  }

  try {
    const notification: Record<string, unknown> = {
      app_id: ONESIGNAL_APP_ID,
      included_segments: ['All'],
      headings: { en: title },
      contents: { en: body },
    }

    if (data) {
      notification.data = data
    }

    if (url) {
      notification.url = url
    }

    const response = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${ONESIGNAL_API_KEY}`,
      },
      body: JSON.stringify(notification),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`OneSignal API error: ${error}`)
    }

    console.log('Push notification sent to all users')
    return true
  } catch (error) {
    console.error('Failed to send push notification:', error)
    return false
  }
}
