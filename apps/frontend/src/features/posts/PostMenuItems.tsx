'use client'

import { useText } from '@/features/preferences/PreferencesProvider'

export type PostAction = { id: string; label: string; onSelect: () => void }

export interface PostMenuViewProps {
  actions: PostAction[]
  open: boolean
  saving: boolean
  error: string
  onOpenChange: (open: boolean) => void
}

// Дар таги меню: «Сохранение…» ё матни хато.
export default function PostMenuStatus({ saving, error }: { saving: boolean; error: string }) {
  const { t } = useText()
  return (
    <>
      {saving && (
        <p role="status" className="p-3 text-sm">
          {t('Сохранение…')}
        </p>
      )}
      {error && (
        <p role="alert" className="p-3 text-sm text-destructive">
          {t(error)}
        </p>
      )}
    </>
  )
}
