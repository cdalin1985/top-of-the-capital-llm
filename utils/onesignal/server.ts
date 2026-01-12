import OneSignal from 'onesignal-node'

const ONESIGNAL_APP_ID = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID!
const ONESIGNAL_API_KEY = process.env.ONESIGNAL_API_KEY!

const client = new OneSignal.Client(ONESIGNAL_APP_ID, ONESIGNAL_API_KEY)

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

    await client.createNotification(notification)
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

    await client.createNotification(notification)
    console.log('Push notification sent to all users')
    return true
  } catch (error) {
    console.error('Failed to send push notification:', error)
    return false
  }
}
