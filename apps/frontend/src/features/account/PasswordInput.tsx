'use client'

import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'

interface PasswordInputProps extends Omit<ComponentProps<typeof Input>, 'type'> {
  passwordLabel?: string
}

export default function PasswordInput({
  passwordLabel = 'пароль',
  className,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  const { t } = useText()
  const label = t(visible ? 'Скрыть' : 'Показать') + ' ' + t(passwordLabel)
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className={cn(className, 'pr-12')} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={props.disabled}
        aria-label={label}
        aria-controls={props.id}
        title={label}
        className="absolute inset-y-0 right-0 my-auto size-11 text-muted-foreground"
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </Button>
    </div>
  )
}
