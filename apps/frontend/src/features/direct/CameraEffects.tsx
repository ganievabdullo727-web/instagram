'use client'

import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { effects } from './camera-effects'

interface CameraEffectsProps {
  // Рақами эффекти интихобшуда.
  selected: number
  disabled: boolean
  onSelect: (index: number) => void
  onShoot: () => void
}

// Эффекти интихобшуда дар мобайн ва худаш тугмаи снимок аст, дар ду тараф ҳамсояҳояш.
export default function CameraEffects({
  selected,
  disabled,
  onSelect,
  onShoot,
}: CameraEffectsProps) {
  const { t } = useText()
  const slots = [-2, -1, 0, 1, 2].map((el) => {
    const index = (selected + el + effects.length) % effects.length
    return { offset: el, index, item: effects[index] }
  })

  return (
    <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2">
      <p className="rounded-full bg-black/50 px-3 py-0.5 text-xs">{t(effects[selected].title)}</p>
      <div className="flex w-full items-center justify-evenly">
        {slots.map(({ offset, index, item }) =>
          offset === 0 ? (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              aria-label={t('Сделать снимок')}
              disabled={disabled}
              className="size-20 rounded-full border-4 border-primary-foreground bg-primary-foreground/30 text-3xl hover:bg-primary-foreground/50 disabled:opacity-100"
              onClick={onShoot}
            >
              {item.icon}
            </Button>
          ) : (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              aria-label={t('Эффект {title}', { title: t(item.title) })}
              className={cn(
                'rounded-full bg-black/50 p-0 text-xl hover:bg-black/70',
                Math.abs(offset) === 1 ? 'size-13' : 'size-11 text-base opacity-80',
              )}
              onClick={() => onSelect(index)}
            >
              {item.icon}
            </Button>
          ),
        )}
      </div>
    </div>
  )
}
