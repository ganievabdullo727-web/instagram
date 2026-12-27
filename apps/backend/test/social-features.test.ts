import { afterAll, beforeAll, expect, it } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { addMedia, password, person, prefix, removePeople, type Person } from './person.js'

let anna: Person
let boris: Person
let admin: Person

async function addPost(author: Person, caption: string) {
  const { body } = await author.agent
    .post('/api/posts')
    .send({ mediaIds: [await addMedia(author.id, 'POST')], caption })
    .expect(201)
  return body.id as string
}

async function addReel(author: Person, caption: string) {
  const { body } = await author.agent
    .post('/api/reels')
    .send({ mediaId: await addMedia(author.id, 'REEL'), caption })
    .expect(201)
  return body.id as string
}

const ids = (items: { id: string }[]) => items.map((el) => el.id)

beforeAll(async () => {
  anna = await person('anna')
  boris = await person('boris')
  admin = await person('admin')
  await prisma.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } })
})
afterAll(removePeople)

it('комментарийи Reels: навиштан, ҷавоб, лайк, ҳисоб; нест кардам — ҷавоби дигар мемонад', async () => {
  const reelId = await addReel(anna, '')
  const path = `/api/reels/${reelId}/comments`
  const { body: comment } = await boris.agent.post(path).send({ text: 'Зӯр' }).expect(201)
  expect(comment).toMatchObject({ reelId, postId: null, text: 'Зӯр' })
  await anna.agent.post(path).send({ text: 'Раҳмат', parentId: comment.id }).expect(201)
  await anna.agent.put(`/api/comments/${comment.id}/like`).expect(204)

  const { body: reel } = await boris.agent.get('/api/reels/' + reelId).expect(200)
  expect(reel.commentCount).toBe(2)
  const { body: list } = await boris.agent.get(path).expect(200)
  expect(list.items).toMatchObject([{ id: comment.id, replyCount: 1, likeCount: 1 }])

  await boris.agent.delete('/api/comments/' + comment.id).expect(204)
  expect(await prisma.comment.count({ where: { reelId } })).toBe(1)
})

it('хештег: саҳифа ва ҷустуҷӯ, иваз кардани подпись, профили пӯшида намебарояд', async () => {
  const tag = 'тег' + prefix
  const postId = await addPost(anna, `Кӯҳ #${tag}`)
  const reelId = await addReel(anna, `Видео #${tag.toUpperCase()}`)
  const page = async () =>
    (await boris.agent.get('/api/tags/' + encodeURIComponent(tag)).expect(200)).body.items
  expect(ids(await page())).toEqual([reelId, postId])
  const { body: found } = await boris.agent.get('/api/search/tags').query({ q: tag }).expect(200)
  expect(found).toEqual([{ tag, count: 2 }])

  await anna.agent
    .patch('/api/posts/' + postId)
    .send({ caption: 'Бе тег' })
    .expect(204)
  expect(ids(await page())).toEqual([reelId])
  await prisma.user.update({ where: { id: anna.id }, data: { isPrivate: true } })
  expect(await page()).toEqual([])
  await prisma.user.update({ where: { id: anna.id }, data: { isPrivate: false } })
})

it('@ном хабар медиҳад, ба худам хабар намеравад', async () => {
  await addPost(anna, `Бо @${boris.username} ва @${anna.username}`)
  const where = { kind: 'MENTION' as const, actorId: anna.id }
  const notices = await prisma.notification.findMany({ where })
  expect(notices.map((el) => el.recipientId)).toEqual([boris.id])
})

it('Story барои дӯстони наздик: бегона намебинад ва файлашро намегирад', async () => {
  const mediaId = await addMedia(anna.id, 'STORY')
  const { body: story } = await anna.agent
    .post('/api/stories')
    .send({ mediaId, closeOnly: true })
    .expect(201)
  expect(story.closeOnly).toBe(true)
  await boris.agent.get('/api/stories/' + story.id).expect(404)
  await boris.agent.get('/api/media/' + mediaId).expect(404)

  await anna.agent.put('/api/me/close-friends/' + boris.id).expect(204)
  await boris.agent.get('/api/stories/' + story.id).expect(200)
  await anna.agent.delete('/api/me/close-friends/' + boris.id).expect(204)
  await boris.agent.get('/api/stories/' + story.id).expect(404)
})

it('блок: якдигарро намебинанд ва навишта наметавонанд', async () => {
  const postId = await addPost(anna, '')
  await boris.agent.put('/api/follows/' + anna.id).expect(204)
  const { body: chat } = await boris.agent.post('/api/direct').send({ userId: anna.id }).expect(201)
  await anna.agent.put('/api/me/blocked/' + boris.id).expect(204)

  await boris.agent.get('/api/profiles/' + anna.username).expect(404)
  await boris.agent.get('/api/posts/' + postId).expect(404)
  await boris.agent.put('/api/follows/' + anna.id).expect(404)
  await boris.agent.post(`/api/direct/${chat.id}/messages`).send({ text: 'Салом' }).expect(403)
  const search = await boris.agent.get('/api/search/users').query({ q: anna.username }).expect(200)
  expect(search.body).toEqual([])
  const mine = await anna.agent.get('/api/profiles/' + boris.username).expect(200)
  expect(mine.body).toMatchObject({ blocked: true, canSeeContent: false })
  expect(ids((await anna.agent.get('/api/me/blocked').expect(200)).body)).toEqual([boris.id])

  await anna.agent.delete('/api/me/blocked/' + boris.id).expect(204)
  await boris.agent.get('/api/posts/' + postId).expect(200)
  expect(await prisma.follow.count({ where: { ownerId: anna.id, followerId: boris.id } })).toBe(0)
})

it('жалоба ба админ меравад, пост нест мешавад, одами оддӣ панелро намебинад', async () => {
  const postId = await addPost(anna, 'Бад')
  const report = { type: 'POST', id: postId, reason: 'SPAM' }
  await boris.agent.post('/api/reports').send(report).expect(204)
  await boris.agent.post('/api/reports').send(report).expect(204)
  expect(await prisma.report.count({ where: { postId } })).toBe(1)
  await anna.agent.post('/api/reports').send(report).expect(400)

  await boris.agent.get('/api/admin/stats').expect(404)
  const { body: stats } = await admin.agent.get('/api/admin/stats').expect(200)
  expect(stats.openReports).toBeGreaterThan(0)
  const { body: reports } = await admin.agent.get('/api/admin/reports').expect(200)
  const mine = reports.items.find((el: { content: string }) => el.content === 'Бад')
  expect(mine).toMatchObject({ type: 'POST', user: { id: anna.id }, reporter: { id: boris.id } })

  await admin.agent.post(`/api/admin/reports/${mine.id}/close`).send({ remove: true }).expect(204)
  await anna.agent.get('/api/posts/' + postId).expect(404)
})

it('бан: сеанс нест мешавад ва даромадан мумкин не, админро бастан мумкин не', async () => {
  const bad = await person('bad')
  await admin.agent.put(`/api/admin/users/${bad.id}/ban`).expect(204)
  await bad.agent.get('/api/auth/me').expect(401)
  const input = { login: bad.username, password }
  await bad.agent.post('/api/auth/login').send(input).expect(403, { code: 'BANNED' })
  await anna.agent.get('/api/profiles/' + bad.username).expect(404)

  await admin.agent.delete(`/api/admin/users/${bad.id}/ban`).expect(204)
  await bad.agent.post('/api/auth/login').send(input).expect(200)
  await admin.agent.put(`/api/admin/users/${admin.id}/ban`).expect(404)
  await admin.agent.delete(`/api/admin/users/${bad.id}`).expect(204)
})

it('аккаунт бо ҳамаи чизаш нест мешавад, пароли нодуруст намегузорад', async () => {
  const guest = await person('guest')
  await addPost(guest, 'Ман меравам')
  await addReel(guest, '')
  const { body: chat } = await guest.agent.post('/api/direct').send({ userId: anna.id }).expect(201)
  const mediaId = await addMedia(guest.id, 'MESSAGE')
  await guest.agent.post(`/api/direct/${chat.id}/messages`).send({ mediaId }).expect(201)

  await guest.agent.delete('/api/me').send({ password: 'wrong' }).expect(400)
  await guest.agent.delete('/api/me').send({ password }).expect(204)
  await guest.agent.get('/api/auth/me').expect(401)
  expect(await prisma.user.count({ where: { id: guest.id } })).toBe(0)
  expect(await prisma.media.count({ where: { ownerId: guest.id } })).toBe(0)
})

it('эфир: обуначӣ хабар мегирад, танҳо соҳиб мебандад', async () => {
  await boris.agent.put('/api/follows/' + anna.id).expect(204)
  const { body: live } = await anna.agent.post('/api/lives').send({ title: 'Салом' }).expect(201)
  const where = { recipientId: boris.id, kind: 'LIVE' as const }
  expect(await prisma.notification.count({ where })).toBe(1)
  const path = '/api/lives/' + anna.username
  expect((await boris.agent.get(path).expect(200)).body).toMatchObject({ id: live.id })
  await boris.agent.delete('/api/lives/' + live.id).expect(404)
  await anna.agent.delete('/api/lives/' + live.id).expect(204)
  await boris.agent.get(path).expect(404)
})

it('аккаунти хизматӣ намоён нест, админи оддӣ намоён аст', async () => {
  const reader = await person('reader')
  await reader.agent.get('/api/profiles/' + admin.username).expect(200)
  await prisma.user.update({ where: { id: admin.id }, data: { isHidden: true } })
  const { body: found } = await reader.agent
    .get('/api/search/users')
    .query({ q: admin.username })
    .expect(200)
  expect(found).toEqual([])
  await reader.agent.get('/api/profiles/' + admin.username).expect(404)
  await reader.agent.put('/api/follows/' + admin.id).expect(404)
  await reader.agent.post('/api/direct').send({ userId: admin.id }).expect(403)

  const story = await prisma.story.create({
    data: { authorId: reader.id, mediaId: await addMedia(reader.id, 'STORY') },
  })
  await admin.agent.put(`/api/stories/${story.id}/view`).expect(204)
  expect(await prisma.storyView.count({ where: { storyId: story.id } })).toBe(0)

  // Худаш профили худро мебинад.
  await admin.agent.get('/api/profiles/' + admin.username).expect(200)
})
