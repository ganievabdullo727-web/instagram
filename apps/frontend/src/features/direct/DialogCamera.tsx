'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Image as ImageIcon,
  Infinity as Keep,
  LayoutGrid,
  RefreshCw,
  RotateCcw,
  Send,
  Timer,
  Type,
  X,
} from 'lucide-react'
import type { Conversation, Message } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { uploadMedia } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import {
  createFrame,
  drawCover,
  drawFrame,
  effects,
  frameHeight,
  frameWidth,
} from './camera-effects'
import CameraRecipients from './CameraRecipients'
import { getConversationsPage, sendMessage } from './direct.api'

const collageSize = 4
// Сколько раз включать оборвавшуюся камеру и пауза между попытками.
const maxAttempts = 8
const restartPause = 400
// Камера телефона открывается и без HTTPS, поэтому снять можно всегда.
const phoneCamera = 'Нажмите круглую кнопку — откроется камера телефона.'
const toolStyle =
  'h-11 justify-start gap-3 rounded-full bg-black/40 px-3 text-primary-foreground hover:bg-black/60 hover:text-primary-foreground'
const roundStyle =
  'size-12 rounded-full bg-black/50 text-primary-foreground hover:bg-black/70 hover:text-primary-foreground'

interface DialogCameraProps {
  // Открытый чат. Без него после съёмки выбирают, кому отправить.
  chat?: { id: string; name: string }
  onSend: (message: Message) => void
  children: ReactNode
}

export default function DialogCamera({ chat, onSend, children }: DialogCameraProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [ready, setReady] = useState(false)
  // Снятый кадр без эффекта: эффект и текст можно поменять и после съёмки.
  const [base, setBase] = useState<HTMLCanvasElement | null>(null)
  const [effectIndex, setEffectIndex] = useState(0)
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [collage, setCollage] = useState(false)
  const [shots, setShots] = useState<HTMLCanvasElement[]>([])
  const [handsFree, setHandsFree] = useState(false)
  const [count, setCount] = useState(0)
  const [once, setOnce] = useState(true)
  const [chats, setChats] = useState<Conversation[] | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const effect = effects[effectIndex]
  const recipientIds = chat ? [chat.id] : selectedIds
  const shooting = open && !base
  const mirror = facing === 'user'
  // Камера в окне не включилась: без HTTPS, без разрешения или занята другой программой.
  const usePhone = !ready && error !== ''

  // Камера работает только во время съёмки: после снимка и закрытия окна она выключается.
  useEffect(() => {
    if (!shooting) return
    let active = true
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = () => {
      clearTimeout(timer)
      for (const el of stream?.getTracks() ?? []) el.stop()
      stream = null
    }
    // Камера оборвалась: другая программа её заняла или устройство не ответило. Сразу после обрыва
    // браузер ещё не видит камеру, поэтому следующая попытка идёт с паузой.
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
        // У оборванной камеры видео показывает пустой кадр 2 × 2. Готовность видна по настоящему.
        const waitFrame = () => {
          if (!active || stream !== next) return
          if (video.videoWidth > 2) {
            setError('')
            setReady(true)
          } else timer = setTimeout(waitFrame, 50)
        }
        video.srcObject = next
        // Ответа play не ждём: у оборванной камеры он не приходит.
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

  // Кадр с эффектом перерисовывается вместе с экраном.
  useEffect(() => {
    if (!open || (!ready && !base)) return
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
  }, [open, ready, base, effect, text, mirror])

  const takeShot = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const shot = createFrame()
    const size = { width: video.videoWidth, height: video.videoHeight }
    drawFrame(shot, video, size, { mirror, effect: effects[0], text: '', time: 0 })
    addShot(shot)
  }

  // Снимок готов сразу, а коллаж ждёт четыре кадра.
  const addShot = (shot: HTMLCanvasElement) => {
    if (!collage) return setBase(shot)

    const next = [...shots, shot]
    if (next.length < collageSize) return setShots(next)
    const result = createFrame()
    const picture = result.getContext('2d')
    if (!picture) return
    const width = frameWidth / 2
    const height = frameHeight / 2
    for (const [index, el] of next.entries()) {
      const box = { x: (index % 2) * width, y: Math.floor(index / 2) * height, width, height }
      drawCover(picture, el, el, box)
    }
    setShots([])
    setBase(result)
  }

  const handleShoot = () => {
    if (usePhone) return phoneRef.current?.click()
    if (handsFree) return setCount(3)
    takeShot()
  }

  // «Свободные руки»: три секунды, чтобы встать перед камерой.
  useEffect(() => {
    if (count === 0) return
    const timer = setTimeout(() => {
      if (count === 1) takeShot()
      setCount(count - 1)
    }, 1000)
    return () => clearTimeout(timer)
  })

  const handleOpen = async (next: boolean) => {
    if (saving) return
    setBase(null)
    setText('')
    setTyping(false)
    setShots([])
    setCount(0)
    setError('')
    setSelectedIds([])
    setOpen(next)
    if (!next || chat) return
    const page = await getConversationsPage()
    setChats(page?.items.filter((el) => el.canSend) ?? [])
  }

  const handleFile = async (file: File) => {
    try {
      const image = await createImageBitmap(file)
      const result = createFrame()
      const picture = result.getContext('2d')
      if (!picture) return
      drawCover(picture, image, image)
      // Без камеры в окне подсказка нужна и перед следующим кадром коллажа.
      if (!collage) setError('')
      addShot(result)
    } catch {
      setError(errorMessages.FILE_TYPE)
    }
  }

  // Каждому чату нужен свой файл: он удаляется, когда получатель его откроет.
  const handleSend = async () => {
    const canvas = canvasRef.current
    if (!canvas || saving) return
    setSaving(true)
    setError('')
    const photo = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.9),
    )
    for (const id of photo ? recipientIds : []) {
      const media = photo ? await uploadMedia(photo, 'MESSAGE') : 'FILE_TYPE'
      const result =
        typeof media === 'string'
          ? media
          : await sendMessage(id, { mediaId: media.mediaId, snapshot: once })
      if (typeof result === 'string') {
        setSaving(false)
        return setError(errorMessages[result])
      }
      onSend(result)
      setSelectedIds((prev) => prev.filter((el) => el !== id))
    }
    setSaving(false)
    setBase(null)
    setOpen(false)
  }

  // Выбранный эффект в центре, по два соседних с каждой стороны.
  const slots = [-2, -1, 0, 1, 2].map((el) => {
    const index = (effectIndex + el + effects.length) % effects.length
    return { offset: el, index, item: effects[index] }
  })

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="direct flex h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none bg-black p-0 text-primary-foreground ring-0 sm:h-[min(860px,94dvh)] sm:max-w-[440px] sm:rounded-3xl"
      >
        {/* Кому отправляем */}
        <header className="relative flex h-13 shrink-0 items-center justify-center px-14">
          <DialogTitle className="truncate text-sm font-normal">
            {chat ? t('Отправка сообщения') + ' ' : t('Моментальный снимок')}
            {chat && <span className="font-semibold">{chat.name}</span>}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t('Камера с эффектами: снимок, коллаж и текст.')}
          </DialogDescription>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('Закрыть')}
              className="absolute right-1 size-11 text-primary-foreground hover:bg-black/60 hover:text-primary-foreground"
            >
              <X className="size-6" />
            </Button>
          </DialogClose>
        </header>
        {/* Кадр */}
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl">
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
            aria-label={t(base ? 'Ваш снимок' : 'Кадр камеры')}
            className="relative size-full bg-black object-cover"
          />
          {!base && !ready && !error && (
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
          {collage && !base && (
            <p className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm">
              {t('Снимок {number} из {total}', { number: shots.length + 1, total: collageSize })}
            </p>
          )}
          {/* Инструменты */}
          <div className="absolute top-1/4 left-2 flex flex-col items-start gap-1">
            <Button
              type="button"
              variant="ghost"
              aria-pressed={typing}
              className={cn(toolStyle, typing && 'bg-primary')}
              onClick={() => setTyping(!typing)}
            >
              <Type /> {t('Текст')}
            </Button>
            {!base && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  aria-pressed={collage}
                  className={cn(toolStyle, collage && 'bg-primary')}
                  onClick={() => {
                    setCollage(!collage)
                    setShots([])
                  }}
                >
                  <LayoutGrid /> {t('Коллаж')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  aria-pressed={handsFree}
                  className={cn(toolStyle, handsFree && 'bg-primary')}
                  onClick={() => setHandsFree(!handsFree)}
                >
                  <Timer /> {t('Свободные руки')}
                </Button>
              </>
            )}
          </div>
          {typing && (
            <Input
              value={text}
              maxLength={80}
              aria-label={t('Текст на снимке')}
              placeholder={t('Напишите на снимке…')}
              className="absolute inset-x-4 top-3 h-11 w-auto rounded-full border-0 bg-black/70 px-4 text-base placeholder:text-primary-foreground/70 dark:bg-black/70"
              onChange={(event) => setText(event.target.value)}
            />
          )}
          {/* Эффекты и кнопка съёмки */}
          <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2">
            <p className="rounded-full bg-black/50 px-3 py-0.5 text-xs">{t(effect.title)}</p>
            <div className="flex w-full items-center justify-evenly">
              {slots.map(({ offset, index, item }) =>
                offset === 0 ? (
                  <Button
                    key={item.id}
                    type="button"
                    variant="ghost"
                    aria-label={t('Сделать снимок')}
                    disabled={(!ready && !usePhone) || base !== null || count > 0}
                    className="size-20 rounded-full border-4 border-primary-foreground bg-primary-foreground/30 text-3xl hover:bg-primary-foreground/50 disabled:opacity-100"
                    onClick={handleShoot}
                  >
                    {item.icon}
                  </Button>
                ) : (
                  <Button
                    key={item.id}
                    type="button"
                    variant="ghost"
                    aria-label={t('Эффект {title}', { title: t(item.title) })}
                    className={cn(
                      'rounded-full bg-black/50 p-0 text-xl hover:bg-black/70',
                      Math.abs(offset) === 1 ? 'size-13' : 'size-11 text-base opacity-80',
                    )}
                    onClick={() => setEffectIndex(index)}
                  >
                    {item.icon}
                  </Button>
                ),
              )}
            </div>
          </div>
        </div>
        {/* Кому отправить */}
        {base && !chat && (
          <CameraRecipients
            chats={chats}
            selectedIds={selectedIds}
            disabled={saving}
            onChange={setSelectedIds}
          />
        )}
        {/* Низ: галерея и смена камеры, после съёмки — отправка */}
        <footer className="flex min-h-18 shrink-0 items-center justify-between gap-2 px-3 pb-[env(safe-area-inset-bottom)]">
          {!base && (
            <>
              <Button
                type="button"
                variant="ghost"
                aria-label={t('Выбрать из галереи')}
                className={roundStyle}
                onClick={() => fileRef.current?.click()}
              >
                <ImageIcon className="size-6" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                aria-label={t('Сменить камеру')}
                className={roundStyle}
                onClick={() => setFacing(mirror ? 'environment' : 'user')}
              >
                <RefreshCw className="size-6" />
              </Button>
            </>
          )}
          {base && (
            <>
              <Button
                type="button"
                variant="ghost"
                aria-label={t('Переснять')}
                className={roundStyle}
                disabled={saving}
                onClick={() => setBase(null)}
              >
                <RotateCcw className="size-6" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                aria-pressed={once}
                className={cn(toolStyle, 'min-w-0 flex-1 justify-center')}
                disabled={saving}
                onClick={() => setOnce(!once)}
              >
                {once ? <span className="font-bold">1</span> : <Keep />}
                <span className="truncate">
                  {t(once ? 'Показать один раз' : 'Оставить в чате')}
                </span>
              </Button>
              <Button
                type="button"
                aria-label={t('Отправить снимок')}
                className="size-12 rounded-full"
                disabled={saving || recipientIds.length === 0}
                onClick={handleSend}
              >
                <Send className="size-5" />
              </Button>
            </>
          )}
          <input
            ref={fileRef}
            type="file"
            hidden
            aria-label={t('Фото из галереи')}
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void handleFile(file)
            }}
          />
          <input
            ref={phoneRef}
            type="file"
            hidden
            aria-label={t('Камера телефона')}
            accept="image/*"
            capture={facing}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void handleFile(file)
            }}
          />
        </footer>
      </DialogContent>
    </Dialog>
  )
}
