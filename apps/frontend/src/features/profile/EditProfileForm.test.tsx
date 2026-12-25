import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterAll, afterEach, expect, test, vi } from 'vitest'
import { uploadMedia } from '@/features/media/media.api'
import EditProfileForm from './EditProfileForm'
import { updateProfile } from './profile.api'

const replace = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh: vi.fn() }) }))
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

test('[014-AC4] скрытое поле выбора фото не растягивается на ширину страницы', () => {
  render(<EditProfileForm settings={settings} />)
  const input = screen.getByLabelText('Новое фото')
  expect(input.classList.contains('sr-only')).toBe(true)
  expect(input.classList.contains('w-full')).toBe(false)
})

test('[002-AC1] форма передаёт загруженный аватар и выбранную приватность', async () => {
  const file = new File(['image'], 'test.png', { type: 'image/png' })
  vi.mocked(uploadMedia).mockResolvedValue({ mediaId: 'avatar', kind: 'IMAGE' })
  vi.mocked(updateProfile).mockResolvedValue(undefined)
  render(<EditProfileForm settings={settings} />)
  fireEvent.change(screen.getByLabelText('Новое фото'), { target: { files: [file] } })
  fireEvent.click(screen.getByRole('switch'))
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  await waitFor(() => expect(replace).toHaveBeenCalledWith('/profile/demo'))
  expect(uploadMedia).toHaveBeenCalledWith(file, 'AVATAR')
  expect(updateProfile).toHaveBeenCalledWith({ ...settings, isPrivate: true, avatarId: 'avatar' })
})
test('[002-AC1] после смены имени форма открывает профиль по сохранённому адресу', async () => {
  vi.mocked(updateProfile).mockResolvedValue(undefined)
  render(<EditProfileForm settings={settings} />)
  fireEvent.change(screen.getByLabelText('Имя пользователя'), { target: { value: 'New.Demo' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
  await waitFor(() => expect(replace).toHaveBeenCalledWith('/profile/new.demo'))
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
  expect(replace).not.toHaveBeenCalled()
})
test('[002-AC1] повторное сохранение использует уже загруженное фото', async () => {
  const file = new File(['image'], 'new-photo.png', { type: 'image/png' })
  vi.mocked(uploadMedia).mockResolvedValue({ mediaId: 'new-avatar', kind: 'IMAGE' })
  vi.mocked(updateProfile).mockResolvedValueOnce('SERVER_ERROR').mockResolvedValueOnce(undefined)
  render(<EditProfileForm settings={settings} />)
  fireEvent.change(screen.getByLabelText('Новое фото'), { target: { files: [file] } })
  const save = screen.getByRole('button', { name: 'Сохранить' })
  fireEvent.click(save)
  await screen.findByRole('alert')
  expect(screen.getByText('new-photo.png')).toBeTruthy()
  fireEvent.click(save)
  await waitFor(() => expect(replace).toHaveBeenCalledWith('/profile/demo'))
  expect(uploadMedia).toHaveBeenCalledTimes(1)
  expect(updateProfile).toHaveBeenLastCalledWith({ ...settings, avatarId: 'new-avatar' })
})

test('[013-AC6] форма сразу сообщает о неподходящем формате аватара', async () => {
  const file = new File(['text'], 'note.txt', { type: 'text/plain' })
  render(<EditProfileForm settings={settings} />)
  fireEvent.change(screen.getByLabelText('Новое фото'), { target: { files: [file] } })
  expect((await screen.findByRole('alert')).textContent).toBe(
    'Выберите фото в формате JPEG, PNG или WebP.',
  )
  expect(uploadMedia).not.toHaveBeenCalled()
})

afterAll(() => {
  vi.unstubAllGlobals()
})
