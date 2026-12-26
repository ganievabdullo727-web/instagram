'use client'

import type { Ref } from 'react'
import { useText } from '@/features/preferences/PreferencesProvider'
import { frameHeight, frameWidth } from './camera-effects'

interface CameraFrameProps {
  videoRef: Ref<HTMLVideoElement>
  canvasRef: Ref<HTMLCanvasElement>
  hasShot: boolean
  loading: boolean
  error: string
  // Сонияҳои «Свободные руки».
  count: number
  // «Снимок 2 аз 4» барои коллаж.
  progress: string
}

// Видеои камера, болояш canvas бо эффект ва хабарҳо.
export default function CameraFrame(props: CameraFrameProps) {
  const { videoRef, canvasRef, hasShot, loading, error, count, progress } = props
  const { t } = useText()
  return (
    <>
      <video
        ref={videoRef}
        muted
        playsInline
        aria-hidden
        className="absolute inset-0 size-full object-cover"
      />
      <canvas
        ref={canvasRef}
        width={frameWidth}
        height={frameHeight}
        role="img"
        aria-label={t(hasShot ? 'Ваш снимок' : 'Кадр камеры')}
        className="relative size-full bg-black object-cover"
      />
      {loading && (
        <p role="status" className="absolute inset-0 flex items-center justify-center">
          {t('Включаем камеру…')}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="absolute inset-x-6 top-1/2 rounded-xl bg-black/70 p-3 text-center"
        >
          {t(error)}
        </p>
      )}
      {count > 0 && (
        <p
          role="status"
          className="absolute inset-0 flex items-center justify-center text-9xl font-bold"
        >
          {count}
        </p>
      )}
      {progress && (
        <p className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm">
          {progress}
        </p>
      )}
    </>
  )
}
