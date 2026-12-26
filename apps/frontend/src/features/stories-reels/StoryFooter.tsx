'use client'

import type { Story } from '@instagram/shared'
import ShareButton from '@/features/share/ShareButton'
import LikeButton from './LikeButton'
import StoryReply from './StoryReply'
import StoryViewers from './StoryViewers'

interface StoryFooterProps {
  story: Story
  isOwner: boolean
  onBusy: (open: boolean) => void
}

// Соҳиб бинандаҳоро мебинад, дигарон ҷавоб менависанд.
export default function StoryFooter({ story, isOwner, onBusy }: StoryFooterProps) {
  return (
    <div className="flex items-end justify-between gap-1">
      {isOwner && <StoryViewers storyId={story.id} onPause={onBusy} />}
      {!isOwner && <StoryReply story={story} onBusy={onBusy} />}
      <div className="flex shrink-0">
        <LikeButton id={story.id} type="STORY" initialLiked={story.liked} />
        {!story.closeOnly && (
          <ShareButton
            content={{ storyId: story.id }}
            path={'/stories/' + story.author.username}
            onPause={onBusy}
          />
        )}
      </div>
    </div>
  )
}
