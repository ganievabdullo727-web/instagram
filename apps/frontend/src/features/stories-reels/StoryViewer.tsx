'use client'

import { useState } from 'react'
import type { Story } from '@instagram/shared'
import { useText } from '@/features/preferences/PreferencesProvider'
import StoryPlayer from './StoryPlayer'

interface StoryViewerProps {
  stories: Story[]
  isOwner: boolean
}

// Аз Story-и аввалини надида сар мекунем.
export default function StoryViewer({ stories, isOwner }: StoryViewerProps) {
  const { t } = useText()
  const [mounted, setMounted] = useState(false)
  const [current, setCurrent] = useState(stories.find((el) => !el.seen)?.id ?? stories[0].id)
  const story = stories.find((el) => el.id === current) ?? stories[0]
  const handleMount = (element: HTMLElement | null) => {
    if (element && !mounted) setMounted(true)
  }

  return (
    <main
      ref={handleMount}
      className="grid h-dvh place-items-center dark bg-black text-foreground md:bg-popover"
    >
      <h1 className="sr-only">{t('Истории {name}', { name: story.author.username })}</h1>
      {mounted && (
        <StoryPlayer
          key={story.id}
          story={story}
          stories={stories}
          isOwner={isOwner}
          onChange={setCurrent}
        />
      )}
    </main>
  )
}
