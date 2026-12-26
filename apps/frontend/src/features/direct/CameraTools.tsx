'use client'

import { LayoutGrid, Timer, Type } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'

export type Tool = 'text' | 'collage' | 'timer'

const tools = [
  { id: 'text', label: 'Текст', icon: Type },
  { id: 'collage', label: 'Коллаж', icon: LayoutGrid },
  { id: 'timer', label: 'Свободные руки', icon: Timer },
] as const

interface CameraToolsProps {
  // Кадомаш фаъол аст.
  active: Tool[]
  // Баъди снимок танҳо матнро иваз кардан мумкин.
  onlyText: boolean
  onToggle: (tool: Tool) => void
}

export default function CameraTools({ active, onlyText, onToggle }: CameraToolsProps) {
  const { t } = useText()
  return (
    <div className="absolute top-1/4 left-2 flex flex-col items-start gap-1">
      {tools
        .filter((el) => el.id === 'text' || !onlyText)
        .map((el) => (
          <Button
            key={el.id}
            type="button"
            variant="ghost"
            aria-pressed={active.includes(el.id)}
            className={cn(
              'h-11 justify-start gap-3 rounded-full bg-black/40 px-3 text-primary-foreground hover:bg-black/60 hover:text-primary-foreground',
              active.includes(el.id) && 'bg-primary',
            )}
            onClick={() => onToggle(el.id)}
          >
            <el.icon /> {t(el.label)}
          </Button>
        ))}
    </div>
  )
}
