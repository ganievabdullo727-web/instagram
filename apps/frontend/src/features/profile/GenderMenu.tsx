'use client'

import { ChevronDown } from 'lucide-react'
import type { Gender } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { useText } from '@/features/preferences/PreferencesProvider'

const genders: { id: Gender | null; label: string }[] = [
  { id: null, label: 'Не указывать' },
  { id: 'MALE', label: 'Мужской' },
  { id: 'FEMALE', label: 'Женский' },
  { id: 'OTHER', label: 'Другой' },
]

interface GenderMenuProps {
  value: Gender | null
  disabled: boolean
  onChange: (value: Gender | null) => void
}

export default function GenderMenu({ value, disabled, onChange }: GenderMenuProps) {
  const { t } = useText()
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="gender">{t('Пол')}</Label>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            id="gender"
            type="button"
            variant="outline"
            className="h-12 justify-between rounded-xl px-4"
            disabled={disabled}
          >
            {t(genders.find((el) => el.id === value)?.label ?? 'Не указывать')}
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width)">
          {genders.map((el) => (
            <DropdownMenuItem
              key={el.id ?? 'none'}
              className="min-h-11"
              onSelect={() => onChange(el.id)}
            >
              {t(el.label)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <p className="text-xs text-muted-foreground">
        {t('Эта информация не будет показываться в вашем общедоступном профиле.')}
      </p>
    </div>
  )
}
