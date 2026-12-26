'use client'

import RichText from '@/features/interface/RichText'
import { useText } from '@/features/preferences/PreferencesProvider'

interface PostTextProps {
  caption: string
  error: string
}

// Подписи пост ва хато, агар лайк ё чизи дигар нашуд.
export default function PostText({ caption, error }: PostTextProps) {
  const { t } = useText()
  return (
    <>
      {caption && (
        <p className="wrap-anywhere whitespace-pre-wrap">
          <RichText text={caption} />
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {t(error)}
        </p>
      )}
    </>
  )
}
