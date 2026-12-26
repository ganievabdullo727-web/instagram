'use client'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useText } from '@/features/preferences/PreferencesProvider'
import { disablePush } from '@/features/push/push'
import { errorMessages } from '@/lib/error-messages'
import { logout } from './account.api'

export default function LogoutButton({ menu = false }: { menu?: boolean }) {
  const { t } = useText()
  const [saving, setSaving] = useState(false)
  const handleLogout = async () => {
    if (saving) return
    setSaving(true)
    // То хабарҳои ман ба одами дигари ин браузер нараванд.
    await disablePush()
    const code = await logout()
    if (code && code !== 'UNAUTHORIZED') {
      setSaving(false)
      toast.error(t(errorMessages[code]))
      return
    }
    window.location.replace('/login')
  }
  if (menu)
    return (
      <DropdownMenuItem disabled={saving} onSelect={handleLogout}>
        {t('Выйти')}
      </DropdownMenuItem>
    )
  return (
    <Button className="h-11" variant="outline" disabled={saving} onClick={handleLogout}>
      {t('Выйти')}
    </Button>
  )
}
