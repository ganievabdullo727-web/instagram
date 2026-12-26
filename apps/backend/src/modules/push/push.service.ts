import type { LiveEvent } from '@instagram/shared'
import { sendNotification, WebPushError } from 'web-push'
import { prisma } from '../../lib/prisma.js'

// Push: хабар ба телефон, вақте сайт пӯшида аст.
// Калидҳо набошанд (дар компютер), ҳеҷ чиз намефиристем.
export const pushKey = process.env.VAPID_PUBLIC_KEY ?? null
const privateKey = process.env.VAPID_PRIVATE_KEY
const subject = process.env.VAPID_SUBJECT ?? 'https://instagram-team.vercel.app'

const texts: Partial<Record<LiveEvent['kind'], string>> = {
  MESSAGE: 'прислал(а) сообщение',
  POST_LIKE: 'нравится ваша публикация',
  REEL_LIKE: 'нравится ваше видео Reels',
  STORY_LIKE: 'нравится ваша история',
  COMMENT_LIKE: 'нравится ваш комментарий',
  COMMENT: 'комментирует вашу публикацию',
  REPLY: 'отвечает на ваш комментарий',
  MENTION: 'упоминает вас',
  FOLLOW: 'подписался(-ась) на вас',
  FOLLOW_REQUEST: 'хочет подписаться на вас',
  REQUEST_ACCEPTED: 'принял(а) вашу заявку',
  LIVE: 'начал(а) прямой эфир',
}

// Ҳамон браузер бори дуюм иҷозат диҳад, сабти кӯҳна иваз мешавад.
export async function saveDevice(
  userId: string,
  input: { endpoint: string; keys: { p256dh: string; auth: string } },
) {
  const { endpoint, keys } = input
  const data = { userId, p256dh: keys.p256dh, auth: keys.auth }
  await prisma.pushDevice.upsert({
    where: { endpoint },
    create: { endpoint, ...data },
    update: data,
  })
}

export async function removeDevice(userId: string, endpoint: string) {
  await prisma.pushDevice.deleteMany({ where: { userId, endpoint } })
}

// Матни паёмро дар push нишон намедиҳем: онро дар экрани қулф ҳама мебинад.
export async function pushEvent(event: LiveEvent) {
  const text = texts[event.kind]
  if (!pushKey || !privateKey || !text) return
  const devices = await prisma.pushDevice.findMany({ where: { userId: event.recipientId } })
  if (devices.length === 0) return
  const actor = await prisma.user.findUnique({
    where: { id: event.actorId },
    select: { username: true },
  })
  if (!actor) return

  let url = '/notifications'
  if (event.kind === 'MESSAGE') url = '/direct/' + event.targetId
  if (event.kind === 'LIVE') url = '/live/' + actor.username
  const payload = JSON.stringify({ title: actor.username, body: text, url })
  for (const el of devices) {
    try {
      const keys = { p256dh: el.p256dh, auth: el.auth }
      const vapidDetails = { subject, publicKey: pushKey, privateKey }
      await sendNotification({ endpoint: el.endpoint, keys }, payload, { vapidDetails })
    } catch (error) {
      // 404 ва 410: одам иҷозатро гирифтааст, дигар намефиристем.
      const gone = error instanceof WebPushError && [404, 410].includes(error.statusCode)
      if (gone) await prisma.pushDevice.deleteMany({ where: { endpoint: el.endpoint } })
      else console.error('Push нарафт:', error instanceof Error ? error.message : error)
    }
  }
}
