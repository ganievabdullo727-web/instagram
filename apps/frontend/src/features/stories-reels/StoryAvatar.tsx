import type { UserCard } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getMediaUrl } from '@/features/media/media.api'

interface StoryAvatarProps {
  user: UserCard
  large?: boolean
}

export default function StoryAvatar({ user, large }: StoryAvatarProps) {
  return (
    <Avatar
      className={
        large ? 'size-15.5 overflow-hidden border-2 border-background after:border-0' : 'size-9'
      }
    >
      {user.avatarId && <AvatarImage src={getMediaUrl(user.avatarId)} alt="" />}
      <AvatarFallback className="text-foreground">
        {user.username.slice(0, 1).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )
}
