'use client'

import { useState } from 'react'
import type { AdminUser } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import PersonRow from '@/features/interface/PersonRow'
import { useText } from '@/features/preferences/PreferencesProvider'
import { deleteUser, toggleBan } from './admin.api'
import DialogConfirm from './DialogConfirm'

interface UserRowProps {
  user: AdminUser
  onChange: (user: AdminUser) => void
  onDelete: () => void
}

export default function UserRow({ user, onChange, onDelete }: UserRowProps) {
  const { language, t } = useText()
  const [dialog, setDialog] = useState<'ban' | 'delete' | null>(null)
  const { banned } = user
  const facts = [
    t('С {date}', { date: new Date(user.createdAt).toLocaleDateString(language) }),
    t('Публикаций: {count}', { count: user.postCount + user.reelCount }),
    t('Жалоб: {count}', { count: user.reportCount }),
  ]

  const handleBan = async () => {
    const code = await toggleBan(user.id, banned)
    if (code) return code
    onChange({ ...user, banned: !banned })
  }

  const handleDelete = async () => {
    const code = await deleteUser(user.id)
    if (code) return code
    onDelete()
  }

  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-1 py-2">
      <div className="min-w-52 flex-1">
        <PersonRow user={user} />
      </div>
      <p className="flex flex-wrap gap-x-4 text-xs text-muted-foreground tabular-nums">
        {facts.map((el) => (
          <span key={el}>{el}</span>
        ))}
      </p>
      {/* Ба админи дигар даст намерасонем */}
      {user.role === 'ADMIN' && <span className="font-semibold">{t('Администратор')}</span>}
      {user.role !== 'ADMIN' && (
        <div className="flex gap-2">
          <Button variant="outline" className="h-11 md:h-9" onClick={() => setDialog('ban')}>
            {t(banned ? 'Разблокировать' : 'Заблокировать')}
          </Button>
          <Button variant="destructive" className="h-11 md:h-9" onClick={() => setDialog('delete')}>
            {t('Удалить')}
          </Button>
        </div>
      )}
      {dialog === 'ban' && (
        <DialogConfirm
          title={t(banned ? 'Разблокировать {name}?' : 'Заблокировать {name}?', {
            name: user.username,
          })}
          text={
            banned
              ? 'Человек снова сможет войти.'
              : 'Человек сразу выйдет из всех браузеров и не сможет войти.'
          }
          label={banned ? 'Разблокировать' : 'Заблокировать'}
          onConfirm={handleBan}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'delete' && (
        <DialogConfirm
          title={t('Удалить {name}?', { name: user.username })}
          text="Аккаунт и всё, что в нём есть, исчезнет навсегда."
          label="Удалить"
          onConfirm={handleDelete}
          onClose={() => setDialog(null)}
        />
      )}
    </li>
  )
}
