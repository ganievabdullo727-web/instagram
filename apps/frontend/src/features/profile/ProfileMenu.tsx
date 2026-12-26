'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ban, Ellipsis, Flag, Star } from 'lucide-react'
import { toast } from 'sonner'
import type { Profile } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useText } from '@/features/preferences/PreferencesProvider'
import DialogBlock from '@/features/safety/DialogBlock'
import DialogReport from '@/features/safety/DialogReport'
import { toggleCloseFriend } from '@/features/safety/safety.api'
import { errorMessages } from '@/lib/error-messages'

interface ProfileMenuProps {
  profile: Profile
}

// «…» дар профили одами дигар: дӯсти наздик, шикоят, блок.
export default function ProfileMenu({ profile }: ProfileMenuProps) {
  const { t } = useText()
  const router = useRouter()
  const [dialog, setDialog] = useState<'report' | 'block' | null>(null)
  const { id, username, closeFriend, blocked } = profile

  const handleCloseFriend = async () => {
    const code = await toggleCloseFriend(id, closeFriend)
    if (code) return toast.error(t(errorMessages[code]))
    toast.success(t(closeFriend ? 'Убран(-а) из близких друзей' : 'Добавлен(-а) в близкие друзья'))
    router.refresh()
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-11 shrink-0 md:size-9"
            aria-label={t('Другие действия')}
          >
            <Ellipsis className="size-6" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          {!blocked && (
            <DropdownMenuItem className="min-h-11" onSelect={handleCloseFriend}>
              <Star />
              {t(closeFriend ? 'Убрать из близких друзей' : 'Добавить в близкие друзья')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="min-h-11" onSelect={() => setDialog('report')}>
            <Flag /> {t('Пожаловаться')}
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            className="min-h-11"
            onSelect={() => setDialog('block')}
          >
            <Ban /> {t(blocked ? 'Разблокировать' : 'Заблокировать')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === 'report' && <DialogReport type="USER" id={id} onClose={() => setDialog(null)} />}
      {dialog === 'block' && (
        <DialogBlock
          user={{ id, username }}
          blocked={blocked}
          onDone={() => router.refresh()}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}
