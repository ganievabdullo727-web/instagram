'use client'

import { useEffect, useRef, useState } from 'react'
import { stopStream } from '@/lib/webrtc'

export type Facing = 'user' | 'environment'

// Чанд бор камераи кандашударо аз нав фаъол мекунем ва танаффуси байнашон.
const maxAttempts = 8
const restartPause = 400
// Камераи телефон бе HTTPS ҳам кушода мешавад, барои ҳамин сурат гирифтан ҳамеша мумкин.
const phoneCamera = 'Нажмите круглую кнопку — откроется камера телефона.'

// Камера танҳо вақти суратгирӣ кор мекунад, баъд хомӯш мешавад.
export function useCamera(shooting: boolean, facing: Facing) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!shooting) return
    let active = true
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = () => {
      clearTimeout(timer)
      stopStream(stream)
      stream = null
    }
    // Камера канда шуд: барномаи дигар гирифт ё дастгоҳ ҷавоб надод. Каме мепоем ва аз нав.
    const restart = (attempt: number) => {
      stop()
      if (!active) return
      setReady(false)
      if (attempt < maxAttempts) timer = setTimeout(() => void start(attempt + 1), restartPause)
      else setError(phoneCamera)
    }
    const start = async (attempt: number) => {
      try {
        const next = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } },
        })
        stream = next
        const video = videoRef.current
        if (!active || !video) return stop()
        for (const el of next.getTracks()) el.onended = () => restart(attempt)
        // Камераи кандашуда кадри холии 2 × 2 медиҳад. Кадри ҳақиқиро мепоем.
        const waitFrame = () => {
          if (!active || stream !== next) return
          if (video.videoWidth > 2) {
            setError('')
            setReady(true)
          } else timer = setTimeout(waitFrame, 50)
        }
        video.srcObject = next
        // Ҷавоби play-ро намепоем: аз камераи кандашуда он намеояд.
        video.play().catch(() => {})
        waitFrame()
      } catch (error) {
        const refused = error instanceof DOMException && error.name === 'NotAllowedError'
        if (attempt > 1 && !refused) restart(attempt)
        else if (active) setError(phoneCamera)
      }
    }
    void start(1)
    return () => {
      active = false
      setReady(false)
      stop()
    }
  }, [shooting, facing])

  return { videoRef, ready, error, setError }
}
