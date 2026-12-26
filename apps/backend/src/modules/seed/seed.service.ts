import * as argon2 from 'argon2'
import { prisma } from '../../lib/prisma.js'
import { password } from '../../lib/validation.js'
import { seedMedia } from './seed-media.js'

// 010 · Dev 2 · Murod. Маълумоти намоишӣ гурӯҳи худро дорад.
type SeedAccount = {
  id: string
  username: string
  email: string
  fullName: string
  passwordHash: string
  isPrivate: boolean
}

const names = [
  'Мира',
  'Тимур',
  'Лола',
  'Камол',
  'Амир',
  'Ситора',
  'Самира',
  'Фарид',
  'Азиза',
  'Умед',
]

export async function fillDatabase(group = 'feed0010') {
  const result = password.safeParse(process.env.SEED_PASSWORD)
  if (!result.success) throw new Error('Задайте SEED_PASSWORD длиной от 8 до 200 символов.')

  function id(number: number) {
    return group + '-0000-4000-8000-0000000000' + number
  }

  let accounts: SeedAccount[] = []
  for (const [index, fullName] of names.entries()) {
    const username = group + '.' + (index + 1)
    const passwordHash = await argon2.hash(result.data, { type: argon2.argon2id })
    accounts = [
      ...accounts,
      {
        id: id(10 + index),
        username,
        email: username + '@example.test',
        fullName,
        passwordHash,
        isPrivate: index === 0,
      },
    ]
  }

  const [owner, follower, pending] = accounts

  await prisma.$transaction(async (tx) => {
    for (const el of accounts) {
      const user = await tx.user.upsert({
        where: { id: el.id, username: el.username, email: el.email },
        create: el,
        update: el,
      })
      if (!user) throw new Error('Конфликт ID демонстрационных данных')
    }

    const links = [
      { followerId: follower.id, ownerId: owner.id, status: 'ACCEPTED' },
      { followerId: pending.id, ownerId: owner.id, status: 'PENDING' },
    ] as const

    for (const el of links) {
      const { followerId, ownerId, status } = el
      await tx.follow.upsert({
        where: { followerId_ownerId: { followerId, ownerId } },
        create: el,
        update: { status },
      })
    }

    // Дар ҷуфт ID-и хурд ҳамеша аввал аст, мисли direct.
    const chats = [
      {
        first: owner.id,
        second: follower.id,
        question: 'Пойдём в горы?',
        answer: 'Да, в субботу.',
      },
      { first: follower.id, second: pending.id, question: 'Где встречаемся?', answer: 'У парка.' },
    ]
    for (const [index, el] of chats.entries()) {
      const pair = { firstUserId: el.first, secondUserId: el.second }
      const chat = await tx.conversation.upsert({
        where: { firstUserId_secondUserId: pair },
        create: { id: id(60 + index), ...pair },
        update: {},
      })
      const messages = [
        { id: id(70 + index * 2), senderId: el.first, text: el.question },
        { id: id(71 + index * 2), senderId: el.second, text: el.answer },
      ]
      for (const item of messages) {
        const data = { ...item, conversationId: chat.id }
        const message = await tx.message.upsert({
          where: { id: item.id, senderId: item.senderId, conversationId: chat.id },
          create: data,
          update: { text: item.text },
        })
        if (!message) throw new Error('Конфликт ID демонстрационных данных')
      }
    }
  })

  const now = new Date()
  const yesterday = new Date(now.getTime() - 25 * 60 * 60 * 1000)
  const examples = [
    {
      authorId: owner.id,
      viewerId: follower.id,
      caption: 'Утро в горах',
      text: 'Красивый кадр!',
      createdAt: now,
    },
    {
      authorId: follower.id,
      viewerId: owner.id,
      caption: 'Прогулка по городу',
      text: 'Где это?',
      createdAt: yesterday,
    },
  ]
  for (const [index, el] of examples.entries()) {
    const { authorId, caption } = el
    const postId = id(20 + index)
    const photo = await seedMedia(id(80 + index), authorId, 'POST')
    const storyFile = await seedMedia(id(82 + index), authorId, 'STORY')
    const reelFile = await seedMedia(id(84 + index), authorId, 'REEL')

    await prisma.$transaction(async (tx) => {
      const post = { id: postId, authorId, caption }
      // Танҳо ID баробар будан кам аст. Сабти дигаронро иваз намекунем.
      const savedPost = await tx.post.upsert({
        where: { id: postId, authorId },
        create: post,
        update: { caption },
      })
      if (!savedPost) throw new Error('Конфликт ID демонстрационных данных')
      const link = await tx.postMedia.upsert({
        where: { postId_position: { postId, position: 0 }, mediaId: photo },
        create: { postId, position: 0, mediaId: photo },
        update: {},
      })
      if (!link) throw new Error('Конфликт ID демонстрационных данных')
      const comment = { id: id(30 + index), postId, authorId: el.viewerId, text: el.text }
      const savedComment = await tx.comment.upsert({
        where: { id: comment.id, authorId: el.viewerId, postId },
        create: comment,
        update: { text: el.text },
      })
      if (!savedComment) throw new Error('Конфликт ID демонстрационных данных')
      const story = { id: id(40 + index), authorId, mediaId: storyFile, createdAt: el.createdAt }
      const savedStory = await tx.story.upsert({
        where: { id: story.id, authorId, mediaId: storyFile },
        create: story,
        update: { createdAt: el.createdAt },
      })
      if (!savedStory) throw new Error('Конфликт ID демонстрационных данных')
      const reel = { id: id(50 + index), authorId, mediaId: reelFile, caption }
      const savedReel = await tx.reel.upsert({
        where: { id: reel.id, authorId, mediaId: reelFile },
        create: reel,
        update: { caption },
      })
      if (!savedReel) throw new Error('Конфликт ID демонстрационных данных')
    })
  }
}
