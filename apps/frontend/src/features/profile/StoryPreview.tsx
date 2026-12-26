interface StoryPreviewProps {
  src: string
  kind: 'IMAGE' | 'VIDEO'
}

// Сурати хурди Story.
export default function StoryPreview({ src, kind }: StoryPreviewProps) {
  if (kind === 'VIDEO')
    return (
      <video
        aria-hidden="true"
        src={src}
        muted
        playsInline
        preload="metadata"
        className="size-full object-cover"
      />
    )
  return (
    <picture className="block size-full">
      <img src={src} alt="" loading="lazy" className="size-full object-cover" />
    </picture>
  )
}
