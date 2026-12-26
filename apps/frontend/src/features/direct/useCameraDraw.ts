'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { drawFrame } from './camera-draw'
import type { CameraEffect } from './camera-effects'

interface DrawInput {
  videoRef: RefObject<HTMLVideoElement | null>
  ready: boolean
  // Снимоки тайёр. null — ҳоло видеои зинда.
  base: HTMLCanvasElement | null
  effect: CameraEffect
  text: string
  mirror: boolean
}

// Кадрро бо эффект ҳар бор аз нав мекашем.
export function useCameraDraw({ videoRef, ready, base, effect, text, mirror }: DrawInput) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!ready && !base) return
    let request = 0
    const draw = (time: number) => {
      const video = videoRef.current
      const canvas = canvasRef.current
      const options = { effect, text, time: time / 1000 }
      if (canvas && base) {
        drawFrame(canvas, base, base, { ...options, mirror: false })
      } else if (canvas && video) {
        const size = { width: video.videoWidth, height: video.videoHeight }
        drawFrame(canvas, video, size, { ...options, mirror })
      }
      request = requestAnimationFrame(draw)
    }
    request = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(request)
  }, [videoRef, ready, base, effect, text, mirror])

  return canvasRef
}
