import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import FollowRequestsScreen from './FollowRequestsScreen'
import { answerFollowRequest } from './access.api'
import { getFollowRequests } from './access.server'

vi.mock('./access.api')
vi.mock('./access.server')
vi.mock('@/features/account/account.server', () => ({
  getCurrentUser: async () => ({ username: 'owner' }),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

test('[003-AC4] [003-AC12] отказ не скрывает заявку, повторное подтверждение убирает её', async () => {
  vi.mocked(getFollowRequests).mockResolvedValue({
    items: [
      {
        id: 'request',
        createdAt: '2026-01-01',
        user: { id: 'reader', username: 'reader', fullName: 'Друг', avatarId: null },
      },
    ],
    nextCursor: null,
  })
  vi.mocked(answerFollowRequest).mockResolvedValueOnce('FORBIDDEN')
  render(await FollowRequestsScreen())
  const button = screen.getByRole('button', { name: 'Подтвердить' })
  fireEvent.click(button)
  fireEvent.click(button)
  expect(answerFollowRequest).toHaveBeenCalledTimes(1)
  expect((await screen.findByRole('alert')).textContent).toBe('Нет доступа.')
  fireEvent.click(button)
  expect(await screen.findByText('Нет запросов на подписку.')).toBeTruthy()
  expect(answerFollowRequest).toHaveBeenCalledWith('request', false)
})
