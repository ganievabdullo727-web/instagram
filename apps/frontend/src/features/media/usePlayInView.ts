import { useEffect, type RefObject } from 'react'

// Видео танҳо вақте мехонад, ки дар экран намоён аст. Берун рафт — меистад.
export function usePlayInView(video: RefObject<HTMLMediaElement | null>, active = true) {
  useEffect(() => {
    const player = video.current
    if (!player || !active) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.65) {
          void player.play().catch(() => {})
        } else {
          player.pause()
        }
      },
      { threshold: 0.65 },
    )
    observer.observe(player)
    return () => observer.disconnect()
  }, [video, active])
}
