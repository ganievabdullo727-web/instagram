import { afterAll, expect, it } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { removeUser } from '../src/modules/account/delete-account.service.js'
import { demoPeople } from '../src/modules/seed/demo-data.js'
import { fillDemo } from '../src/modules/seed/demo.service.js'

const usernames = demoPeople.map((el) => el.username)

afterAll(async () => {
  const users = await prisma.user.findMany({ where: { username: { in: usernames } } })
  for (const el of users) await removeUser(el.id)
})

it('маълумоти намоишӣ: ҳар кас пост, Reel ва Story дорад, бори дуюм нусха намешавад', async () => {
  await fillDemo()
  const count = async () => ({
    posts: await prisma.post.count({ where: { author: { username: { in: usernames } } } }),
    reels: await prisma.reel.count({ where: { author: { username: { in: usernames } } } }),
    stories: await prisma.story.count({ where: { author: { username: { in: usernames } } } }),
  })
  const first = await count()
  expect(first).toEqual({ posts: 24, reels: 12, stories: 24 })
  expect(await fillDemo()).toBe(0)
  expect(await count()).toEqual(first)
}, 60_000)
