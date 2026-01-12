'use server'
import { createClient } from '@/utils/supabase/server'
import { sendPushNotification } from '@/utils/onesignal/server'
import { NotificationType } from '@/types/database'

interface CreateNotificationParams {
  userId: string
  type: NotificationType
  title: string
  body: string
  data?: Record<string, unknown>
  sendPush?: boolean
}

export async function createNotification({
  userId,
  type,
  title,
  body,
  data = {},
  sendPush = true,
}: CreateNotificationParams) {
  const supabase = await createClient()

  // Save to database
  const { error } = await supabase.from('notifications').insert({
    user_id: userId,
    type,
    title,
    body,
    data,
  })

  if (error) {
    console.error('Failed to create notification:', error)
    return { success: false, error: error.message }
  }

  // Send push notification
  if (sendPush) {
    await sendPushNotification({
      userIds: [userId],
      title,
      body,
      data: { type, ...data },
    })
  }

  return { success: true }
}

export async function notifyChallengeReceived(
  defenderId: string,
  challengerName: string,
  discipline: string,
  matchId: string
) {
  return createNotification({
    userId: defenderId,
    type: 'challenge_received',
    title: 'New Challenge!',
    body: `${challengerName} has challenged you to ${discipline}`,
    data: { matchId, challengerName },
  })
}

export async function notifyChallengeAccepted(
  challengerId: string,
  defenderName: string,
  matchId: string
) {
  return createNotification({
    userId: challengerId,
    type: 'challenge_accepted',
    title: 'Challenge Accepted!',
    body: `${defenderName} accepted your challenge`,
    data: { matchId, defenderName },
  })
}

export async function notifyMatchScheduled(
  userId: string,
  opponentName: string,
  venue: string,
  scheduledTime: string,
  matchId: string
) {
  return createNotification({
    userId,
    type: 'match_scheduled',
    title: 'Match Scheduled',
    body: `Your match vs ${opponentName} is set for ${venue}`,
    data: { matchId, opponentName, venue, scheduledTime },
  })
}

export async function notifyMatchCompleted(
  userId: string,
  opponentName: string,
  won: boolean,
  matchId: string
) {
  return createNotification({
    userId,
    type: 'match_completed',
    title: won ? 'Victory!' : 'Match Complete',
    body: won
      ? `You defeated ${opponentName}!`
      : `${opponentName} won the match`,
    data: { matchId, opponentName, won },
  })
}

export async function notifyRankChanged(
  userId: string,
  oldRank: number,
  newRank: number
) {
  const improved = newRank < oldRank
  return createNotification({
    userId,
    type: 'rank_changed',
    title: improved ? 'Rank Up!' : 'Rank Changed',
    body: improved
      ? `You moved up to rank #${newRank}!`
      : `Your rank changed to #${newRank}`,
    data: { oldRank, newRank },
  })
}

export async function markNotificationAsRead(notificationId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId)

  return { success: !error }
}

export async function markAllNotificationsAsRead(userId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false)

  return { success: !error }
}
