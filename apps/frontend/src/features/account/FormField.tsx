'use client'

import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useText } from '@/features/preferences/PreferencesProvider'
import PasswordInput from './PasswordInput'

interface FormFieldProps extends ComponentProps<typeof Input> {
  id: string
  label: string
  error?: string
  // «Показать текущий пароль»: ном барои тугмаи чашмак.
  passwordLabel?: string
}

// Як майдони форма: ном, майдон ва хато дар зераш.
export default function FormField({
  label,
  error,
  type = 'text',
  passwordLabel,
  ...props
}: FormFieldProps) {
  const { t } = useText()
  const { id } = props
  const inputProps = {
    ...props,
    'aria-invalid': error !== undefined,
    'aria-describedby': error ? id + '-error' : undefined,
    className: 'h-12 rounded-xl px-4 text-base md:text-sm',
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{t(label)}</Label>
      {type === 'password' ? (
        <PasswordInput {...inputProps} passwordLabel={passwordLabel} />
      ) : (
        <Input {...inputProps} type={type} />
      )}
      {error && (
        <p id={id + '-error'} role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
    </div>
  )
}
