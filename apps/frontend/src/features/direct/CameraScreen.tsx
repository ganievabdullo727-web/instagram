'use client'

import { useEffect, useRef, useState } from 'react'
import type { Message } from '@instagram/shared'
import { Input } from '@/components/ui/input'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { collageSize, createCollage, createFrame, drawCover, drawFrame } from './camera-draw'
import { effects } from './camera-effects'
import CameraEffects from './CameraEffects'
import CameraFrame from './CameraFrame'
import CameraPick from './CameraPick'
import CameraSend from './CameraSend'
import CameraTools, { type Tool } from './CameraTools'
import { useCamera, type Facing } from './useCamera'
import { useCameraDraw } from './useCameraDraw'

interface CameraScreenProps {
  chat?: { id: string }
  saving: boolean
  onSaving: (saving: boolean) => void
  onSend: (message: Message) => void
  onClose: () => void
}

export default function CameraScreen({
  chat,
  saving,
  onSaving,
  onSend,
  onClose,
}: CameraScreenProps) {
  const { t } = useText()
  const [facing, setFacing] = useState<Facing>('user')
  // Снимок бе эффект: эффект ва матнро баъд ҳам иваз кардан мумкин.
  const [base, setBase] = useState<HTMLCanvasElement | null>(null)
  const [shots, setShots] = useState<HTMLCanvasElement[]>([])
  const [effectIndex, setEffectIndex] = useState(0)
  const [text, setText] = useState('')
  const [tools, setTools] = useState<Tool[]>([])
  const [count, setCount] = useState(0)
  const { videoRef, ready, error, setError } = useCamera(!base, facing)
  const phoneRef = useRef<HTMLInputElement>(null)
  const mirror = facing === 'user'
  const collage = tools.includes('collage')
  const canvasRef = useCameraDraw({
    videoRef,
    ready,
    base,
    effect: effects[effectIndex],
    text,
    mirror,
  })
  // Камера дар равзана нашуд: бе HTTPS, бе иҷозат ё банд аст.
  const usePhone = !ready && error !== ''

  // Снимок фавран тайёр, коллаж чор кадрро мепояд.
  const addShot = (shot: HTMLCanvasElement) => {
    if (!collage) return setBase(shot)
    const next = [...shots, shot]
    if (next.length < collageSize) return setShots(next)
    setShots([])
    setBase(createCollage(next))
  }

  const takeShot = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const shot = createFrame()
    const size = { width: video.videoWidth, height: video.videoHeight }
    drawFrame(shot, video, size, { mirror, effect: effects[0], text: '', time: 0 })
    addShot(shot)
  }

  // «Свободные руки»: се сония, то пеши камера истӣ.
  useEffect(() => {
    if (count === 0) return
    const timer = setTimeout(() => {
      if (count === 1) takeShot()
      setCount(count - 1)
    }, 1000)
    return () => clearTimeout(timer)
  })

  const handleShoot = () => {
    if (usePhone) return phoneRef.current?.click()
    if (tools.includes('timer')) return setCount(3)
    takeShot()
  }

  const handleTool = (tool: Tool) => {
    setTools((prev) => (prev.includes(tool) ? prev.filter((el) => el !== tool) : [...prev, tool]))
    if (tool === 'collage') setShots([])
  }

  const handleFile = async (file: File) => {
    try {
      const image = await createImageBitmap(file)
      const shot = createFrame()
      const picture = shot.getContext('2d')
      if (!picture) return
      drawCover(picture, image, image)
      // Бе камера маслиҳат барои кадри дигари коллаж ҳам лозим.
      if (!collage) setError('')
      addShot(shot)
    } catch {
      setError(errorMessages.FILE_TYPE)
    }
  }

  const getPhoto = () =>
    new Promise<Blob | null>((resolve) => {
      if (canvasRef.current) canvasRef.current.toBlob(resolve, 'image/jpeg', 0.9)
      else resolve(null)
    })

  return (
    <>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl">
        <CameraFrame
          videoRef={videoRef}
          canvasRef={canvasRef}
          hasShot={base !== null}
          loading={!base && !ready && !error}
          error={error}
          count={count}
          progress={
            collage && !base
              ? t('Снимок {number} из {total}', { number: shots.length + 1, total: collageSize })
              : ''
          }
        />
        <CameraTools active={tools} onlyText={base !== null} onToggle={handleTool} />
        {tools.includes('text') && (
          <Input
            value={text}
            maxLength={80}
            aria-label={t('Текст на снимке')}
            placeholder={t('Напишите на снимке…')}
            className="absolute inset-x-4 top-3 h-11 w-auto rounded-full border-0 bg-black/70 px-4 text-base placeholder:text-primary-foreground/70 dark:bg-black/70"
            onChange={(event) => setText(event.target.value)}
          />
        )}
        <CameraEffects
          selected={effectIndex}
          disabled={(!ready && !usePhone) || base !== null || count > 0}
          onSelect={setEffectIndex}
          onShoot={handleShoot}
        />
      </div>
      {base && (
        <CameraSend
          chat={chat}
          saving={saving}
          getPhoto={getPhoto}
          onSaving={onSaving}
          onSend={onSend}
          onError={setError}
          onRetake={() => setBase(null)}
          onClose={onClose}
        />
      )}
      {!base && (
        <CameraPick
          facing={facing}
          phoneRef={phoneRef}
          onFile={handleFile}
          onSwitch={() => setFacing(mirror ? 'environment' : 'user')}
        />
      )}
    </>
  )
}
