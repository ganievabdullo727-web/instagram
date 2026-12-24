import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import LoginScreen from './LoginScreen'
import RegisterScreen from './RegisterScreen'
import PasswordScreen from './PasswordScreen'
import { register, changePassword, login } from './account.api'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }))
vi.mock('./account.api', () => ({ register: vi.fn(), login: vi.fn(), changePassword: vi.fn() }))
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

test('[001-AC6] гость видит вход и ссылку на регистрацию без данных аккаунтов', () => {
  render(<LoginScreen />)
  expect(screen.getByText(/Учебный проект/)).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Создать новый аккаунт' }).getAttribute('href')).toBe(
    '/register',
  )
  expect(screen.getByRole('textbox').getAttribute('value')).toBeFalsy()
  expect(screen.queryByRole('img')).toBeNull()
})

test('[001-AC2] регистрация указывает все пропущенные поля до отправки', async () => {
  render(<RegisterScreen />)
  expect(screen.getByText(/Учебный проект/)).toBeTruthy()
  expect(screen.getByRole('link').getAttribute('href')).toBe('/login')
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
  expect(await screen.findAllByRole('alert')).toHaveLength(4)
  for (const el of ['Электронный адрес', 'Имя и фамилия', 'Пароль', 'Имя пользователя']) {
    expect(screen.getByLabelText(el).getAttribute('aria-invalid')).toBe('true')
  }
  expect(register).not.toHaveBeenCalled()
})

test('[001-AC11] недопустимое имя и короткий пароль отмечены у полей', async () => {
  render(<RegisterScreen />)
  fireEvent.change(screen.getByLabelText('Имя пользователя'), { target: { value: 'имя 1' } })
  fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'demo123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
  expect(await screen.findByText(/латинские буквы/)).toBeTruthy()
  expect(screen.getByText(/Минимум 8/)).toBeTruthy()
  expect(register).not.toHaveBeenCalled()
})

test('[001-AC9] сервер получает только текущий и подтверждённый новый пароль', async () => {
  render(<PasswordScreen />)
  fireEvent.change(screen.getByLabelText('Текущий пароль'), { target: { value: 'demo-old' } })
  fireEvent.change(screen.getByLabelText('Новый пароль'), { target: { value: 'demo-new' } })
  fireEvent.change(screen.getByLabelText('Повторите новый пароль'), {
    target: { value: 'demo-err' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Изменить пароль' }))
  expect(await screen.findByText('Пароли не совпадают.')).toBeTruthy()
  expect(changePassword).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Повторите новый пароль'), {
    target: { value: 'demo-new' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Изменить пароль' }))
  expect(await screen.findByRole('status')).toBeTruthy()
  expect(changePassword).toHaveBeenCalledWith({
    currentPassword: 'demo-old',
    newPassword: 'demo-new',
  })
})

test('[001-AC5] вход сохраняет логин после отказа', async () => {
  vi.mocked(login).mockResolvedValue('WRONG_LOGIN')
  render(<LoginScreen />)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'demo' } })
  fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'demo-old' } })
  fireEvent.click(screen.getByRole('button', { name: 'Войти' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Неверный логин или пароль.')
  expect(screen.getByDisplayValue('demo')).toBeTruthy()
})

test.each([
  { Screen: LoginScreen, label: 'Пароль', show: 'Показать пароль', hide: 'Скрыть пароль' },
  { Screen: RegisterScreen, label: 'Пароль', show: 'Показать пароль', hide: 'Скрыть пароль' },
  {
    Screen: PasswordScreen,
    label: 'Новый пароль',
    show: 'Показать новый пароль',
    hide: 'Скрыть новый пароль',
  },
])(
  '[001] $show раскрывает только выбранное поле и сохраняет ввод',
  ({ Screen, label, show, hide }) => {
    render(<Screen />)
    const field = screen.getByLabelText(label, { exact: true })
    const buttons = screen.getAllByRole('button', { name: show })
    expect(buttons).toHaveLength(1)
    expect(field.getAttribute('type')).toBe('password')
    fireEvent.change(field, { target: { value: 'test-value-1' } })
    expect(buttons[0].getAttribute('type')).toBe('button')
    fireEvent.click(buttons[0])
    expect(field.getAttribute('type')).toBe('text')
    if (label === 'Новый пароль') {
      expect(screen.getByLabelText('Текущий пароль', { exact: true }).getAttribute('type')).toBe(
        'password',
      )
    }
    fireEvent.click(screen.getByRole('button', { name: hide }))
    expect(field.getAttribute('type')).toBe('password')
    expect(screen.getByDisplayValue('test-value-1')).toBe(field)
    expect(login).not.toHaveBeenCalled()
    expect(register).not.toHaveBeenCalled()
    expect(changePassword).not.toHaveBeenCalled()
  },
)
