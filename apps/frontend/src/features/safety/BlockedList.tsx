'use client'

import { useState } from 'react'
import type { UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import PersonRow from '@/features/interface/PersonRow'
import { useText } from '@/features/preferences/PreferencesProvider'
import DialogBlock from './DialogBlock'

interface BlockedListProps {
  initialItems: UserCard[]
}

export default function BlockedList({ initialItems }: BlockedListProps) {
  const { t } = useText()
  const [items, setItems] = useState(initialItems)
  const [selected, setSelected] = useState<UserCard | null>(null)

  return (
    <section className="grid gap-1">
      {items.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">{t('Вы никого не заблокировали.')}</p>
      )}
      {items.map((el) => (
        <PersonRow key={el.id} user={el}>
          <Button variant="secondary" className="h-11 md:h-9" onClick={() => setSelected(el)}>
            {t('Разблокировать')}
          </Button>
        </PersonRow>
      ))}
      {selected && (
        <DialogBlock
          user={selected}
          blocked
          onDone={() => setItems((prev) => prev.filter((el) => el.id !== selected.id))}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  )
}
