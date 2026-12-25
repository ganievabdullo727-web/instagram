import { expect, it, vi } from 'vitest'
import type { UserCard } from '@instagram/shared'
import { api } from '@/lib/api'
import { searchUsers } from './search.api'

vi.mock('@/lib/api', () => ({ api: { get: vi.fn() }, getErrorCode: vi.fn() }))

it('[004-AC1] [004-AC2] поиск из окна «Поделиться» принимает один аргумент', async () => {
  const query = 'ПОЛУЧАТЕЛЬ'
  const cards: UserCard[] = [
    {
      id: '00000000-0000-4000-8000-000000000004',
      username: 'demo',
      fullName: 'Получатель',
      avatarId: null,
    },
  ]
  vi.mocked(api.get).mockResolvedValueOnce({ data: cards })

  await expect(searchUsers(query)).resolves.toEqual(cards)
  expect(api.get).toHaveBeenCalledExactlyOnceWith('/search/users', { params: { q: query } })
})
