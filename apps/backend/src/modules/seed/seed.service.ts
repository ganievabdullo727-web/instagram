import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { Readable } from 'node:stream'
import * as argon2 from 'argon2'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { password } from '../../lib/validation.js'
import { mediaFolder, saveMedia } from '../media/media.service.js'

// 010 · Dev 2 · Murod. У тестового набора своя группа.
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

// Те же файлы, что в тестах 013 и 007. Тип и длительность проверяет 013.
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)
const video = new URL('../../../../../e2e/007-video.mp4', import.meta.url)

async function seedMedia(id: string, ownerId: string, purpose: 'POST' | 'STORY' | 'REEL') {
  const existing = await prisma.media.findUnique({
    where: { id },
    select: { ownerId: true, purpose: true, fileName: true },
  })
  if (existing) {
    if (existing.ownerId !== ownerId || existing.purpose !== purpose)
      throw new Error('Медиа занято')
    const name = z.uuid().parse(existing.fileName)
    const path = mediaFolder + name
    if (!existsSync(path)) {
      const bytes = purpose === 'REEL' ? readFileSync(video) : png
      writeFileSync(path, bytes, { flag: 'wx' })
    }
    return id
  }

  const file = purpose === 'REEL' ? createReadStream(video) : Readable.from([png])
  const result = await saveMedia(ownerId, purpose, file)
  if (typeof result === 'string') throw new Error(result)
  // 013 выдаёт случайный ID. Закрепляем ключ набора до первой привязки.
  await prisma.media.update({ where: { id: result.mediaId }, data: { id } })
  return id
}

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

    // В паре меньший ID всегда первый, как в 011.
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
      // Совпадения ID недостаточно. Чужие записи не перезаписываем.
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
