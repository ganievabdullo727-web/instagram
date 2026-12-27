import { randomBytes } from 'node:crypto'
import { createReadStream } from 'node:fs'
import type { MediaPurpose } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { getTags } from '../../lib/text.js'
import { hashPassword } from '../account/account.service.js'
import { removeUser } from '../account/delete-account.service.js'
import { saveMedia } from '../media/upload.service.js'
import { demoComments, demoPeople, type DemoPerson } from './demo-data.js'

const folder = new URL('../../../prisma/demo/', import.meta.url)
const hour = 60 * 60 * 1000

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * hour)
}

// Файл бо ҳамон роҳе меравад, ки аз сайт меояд: тип, андоза ва вақт месанҷем.
async function addFile(ownerId: string, purpose: MediaPurpose, name: string) {
  const result = await saveMedia(ownerId, purpose, createReadStream(new URL(name, folder)))
  if (typeof result === 'string') throw new Error(name + ': ' + result)
  return result.mediaId
}

async function addPost(authorId: string, caption: string, files: string[], hours: number) {
  const post = await prisma.post.create({
    data: {
      authorId,
      caption,
      createdAt: hoursAgo(hours),
      tags: { create: getTags(caption).map((el) => ({ tag: el })) },
    },
  })
  for (const [position, el] of files.entries()) {
    const mediaId = await addFile(authorId, 'POST', el)
    await prisma.postMedia.create({ data: { postId: post.id, position, mediaId } })
  }
}

async function addStory(authorId: string, name: string, hours: number) {
  const mediaId = await addFile(authorId, 'STORY', name)
  return prisma.story.create({ data: { authorId, mediaId, createdAt: hoursAgo(hours) } })
}

// Як одам: аватар, ду пост, Reel, ду Story ва «Актуальное».
async function addPerson(person: DemoPerson, index: number) {
  const { username, fullName, bio, scene, photoText, videoText } = person
  const next = demoPeople[(index + 5) % demoPeople.length]
  // Паролро касе намедонад: ба ин аккаунт даромада намешавад.
  const passwordHash = await hashPassword(randomBytes(32).toString('hex'))
  const { id } = await prisma.user.create({
    data: {
      username,
      fullName,
      email: username + '@example.test',
      bio: bio + '\nДемо-профиль',
      passwordHash,
    },
  })
  const avatarId = await addFile(id, 'AVATAR', scene + '-1.jpg')
  await prisma.user.update({ where: { id }, data: { avatarId } })

  await addPost(
    id,
    photoText,
    [scene + '-2.jpg', scene + '-3.jpg'],
    ((index + 6) % demoPeople.length) * 2 + 2,
  )
  await addPost(id, next.videoText, [next.scene + '.mp4'], index * 2 + 1)

  const mediaId = await addFile(id, 'REEL', scene + '.mp4')
  const tags = { create: getTags(videoText).map((el) => ({ tag: el })) }
  await prisma.reel.create({
    data: { authorId: id, mediaId, caption: videoText, createdAt: hoursAgo(index), tags },
  })

  const video = await addStory(id, scene + '.mp4', 2)
  const photo = await addStory(id, next.scene + '-3.jpg', 1)
  await prisma.previewHighlight.create({
    data: {
      ownerId: id,
      title: 'Лучшее',
      stories: {
        create: [
          { storyId: video.id, position: 0 },
          { storyId: photo.id, position: 1 },
        ],
      },
    },
  })
}

// Ҳар кас чанд каси дигарро лайк мекунад ва менависад. Шумора гуногун мебарояд.
async function addReactions(ids: string[]) {
  const posts = await prisma.post.findMany({ where: { authorId: { in: ids } } })
  for (const [index, el] of posts.entries()) {
    const people = ids.filter((item) => item !== el.authorId).slice(index % 6)
    const data = people.map((item) => ({ postId: el.id, userId: item }))
    await prisma.postLike.createMany({ data, skipDuplicates: true })
    const text = demoComments[index % demoComments.length]
    await prisma.comment.create({ data: { postId: el.id, authorId: people[0], text } })
  }
  const reels = await prisma.reel.findMany({ where: { authorId: { in: ids } } })
  for (const [index, el] of reels.entries()) {
    const people = ids.filter((item) => item !== el.authorId).slice(index % 5)
    const data = people.map((item) => ({ reelId: el.id, userId: item }))
    await prisma.reelLike.createMany({ data, skipDuplicates: true })
    const text = demoComments[(index + 2) % demoComments.length]
    await prisma.comment.create({ data: { reelId: el.id, authorId: people[0], text } })
  }
}

// viewer — кӣ бояд Stories-и онҳоро дар лента бинад. Обуна аз ду тараф мешавад.
// Чор каси охир бе обуна мемонанд, то дар «Рекомендации» бароянд.
async function addFollows(ids: string[], viewer?: string) {
  const user = viewer ? await prisma.user.findUnique({ where: { username: viewer } }) : null
  if (viewer && !user) throw new Error(`Одами @${viewer} ёфт нашуд`)
  const friends = user ? [...ids.slice(0, -4), user.id] : []
  for (const people of [ids, friends]) {
    for (const el of people) {
      const others = people.filter((item) => item !== el)
      const data = others.map((item) => ({
        followerId: el,
        ownerId: item,
        status: 'ACCEPTED' as const,
      }))
      await prisma.follow.createMany({ data, skipDuplicates: true })
    }
  }
}

// Бори аввал ҳамаро месозад. Бори дигар танҳо Stories-ро нав мекунад: онҳо 24 соат намоёнанд.
export async function fillDemo(viewer?: string) {
  let added = 0
  for (const [index, el] of demoPeople.entries()) {
    const user = await prisma.user.findUnique({
      where: { username: el.username },
      select: { id: true, email: true, _count: { select: { previewHighlights: true } } },
    })
    if (user && user.email !== el.username + '@example.test')
      throw new Error(`Номи @${el.username} банд аст`)
    // «Актуальное» охирин қадам аст. Набошад, бори гузашта нимкора мондааст.
    if (user && user._count.previewHighlights > 0) continue
    if (user) await removeUser(user.id)
    await addPerson(el, index)
    added += 1
  }

  const emails = demoPeople.map((el) => el.username + '@example.test')
  const users = await prisma.user.findMany({
    where: { email: { in: emails } },
    orderBy: { username: 'asc' },
  })
  const ids = users.map((el) => el.id)
  if (added > 0) await addReactions(ids)
  await addFollows(ids, viewer)
  await prisma.story.updateMany({
    where: { authorId: { in: ids } },
    data: { createdAt: new Date() },
  })
  return added
}
