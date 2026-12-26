'use client'

import { useState } from 'react'

interface ReportMediaProps {
  reportId: string
  isReel: boolean
}

// Намуди файли пост ва Story номаълум аст: аввал сурат, нашуд — видео.
export default function ReportMedia({ reportId, isReel }: ReportMediaProps) {
  const [isVideo, setIsVideo] = useState(isReel)
  const src = '/api/admin/reports/' + reportId + '/media'
  const className = 'size-28 rounded-lg bg-muted object-cover'

  if (isVideo)
    return <video src={src} controls playsInline preload="metadata" className={className} />
  return (
    <picture>
      <img src={src} alt="" className={className} onError={() => setIsVideo(true)} />
    </picture>
  )
}
