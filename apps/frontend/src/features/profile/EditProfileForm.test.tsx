import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, expect, test, vi } from 'vitest'
import { uploadMedia } from '@/features/media/media.api'
import EditProfileForm from './EditProfileForm'
import { updateProfile } from './profile.api'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('./profile.api', () => ({ updateProfile: vi.fn() }))
vi.mock('@/features/media/media.api', () => ({ uploadMedia: vi.fn(), getMediaUrl: vi.fn() }))
vi.stubGlobal(
  'ResizeObserver',
  vi.fn(function () {
    return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }
  }),
)
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const settings = {
  username: 'demo',
  fullName: 'Demo',
  website: '',
  bio: '',
  gender: null,
  avatarId: null,
  isPrivate: false,
}

test('[002-AC1] форма передаёт загруженный аватар и выбранную приватность', async () => {
  const file = new File(['image'], 'test.png', { type: 'image/png' })
  vi.mocked(uploadMedia).mockResolvedValue({ mediaId: 'avatar', kind: 'IMAGE' })
  vi.mocked(updateProfile).mockResolvedValue(undefined)
  render(<EditProfileForm settings={settings} />)
  fireEvent.change(screen.getByLabelText('Новое фото'), { target: { files: [file] } })
  fireEvent.click(screen.getByRole('switch'))
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect(await screen.findByText('Сохранено')).toBeTruthy()
  expect(uploadMedia).toHaveBeenCalledWith(file, 'AVATAR')
  expect(updateProfile).toHaveBeenCalledWith({ ...settings, isPrivate: true, avatarId: 'avatar' })
})
test('[002-AC3] отказ сохраняет ввод и отмечает поле занятого имени', async () => {
  vi.mocked(updateProfile).mockResolvedValue('USERNAME_TAKEN')
  render(<EditProfileForm settings={settings} />)
  const username = screen.getByLabelText('Имя пользователя')
  fireEvent.change(username, { target: { value: 'taken' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Это имя уже занято.')
  expect(username.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByDisplayValue('taken')).toBeTruthy()
})
afterAll(() => {
  vi.unstubAllGlobals()
})
