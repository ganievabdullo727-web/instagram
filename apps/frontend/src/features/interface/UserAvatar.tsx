import type { UserCard } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getMediaUrl } from '@/features/media/media.api'

interface UserAvatarProps {
  user: Pick<UserCard, 'username' | 'avatarId'>
  className?: string
}

// Сурати одам. Сурат набошад — ҳарфи аввали номаш.
export default function UserAvatar({ user, className = 'size-9' }: UserAvatarProps) {
  return (
    <Avatar className={className}>
      {user.avatarId && <AvatarImage src={getMediaUrl(user.avatarId)} alt="" />}
      <AvatarFallback>{user.username.slice(0, 1).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}
