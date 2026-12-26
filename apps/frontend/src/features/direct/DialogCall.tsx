'use client'

import { useEffect, useState } from 'react'
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { getMediaUrl } from '@/features/media/media.api'
import { socket } from '@/features/notifications/live-events'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import './direct.css'
import { startRingtone } from './ringtone'
import { useCallZustand } from './useCallZustand'

const roundStyle =
  'size-14 rounded-full bg-white/15 text-primary-foreground hover:bg-white/25 hover:text-primary-foreground'

// Подключает поток к видео. Повторное присваивание того же потока прервало бы звук.
function attach(video: HTMLVideoElement | null, stream: MediaStream | null) {
  if (video && video.srcObject !== stream) video.srcObject = stream
}

function getDuration(seconds: number) {
  const rest = String(seconds % 60).padStart(2, '0')
  return Math.floor(seconds / 60) + ':' + rest
}

// Окно звонка. Стоит один раз в LiveCounters, поэтому входящий виден на любой странице.
export default function DialogCall() {
  const { t } = useText()
  const { call, localStream, remoteStream, micOn, cameraOn, notice } = useCallZustand()
  const { acceptCall, endCall, handleEvent, toggleMic, toggleCamera, clearNotice } =
    useCallZustand()
  const [seconds, setSeconds] = useState(0)
  const status = call?.status
  const isWaiting = status === 'CALLING' || status === 'RINGING'
  const hasRemoteVideo = (remoteStream?.getVideoTracks().length ?? 0) > 0
  const hasCamera = (localStream?.getVideoTracks().length ?? 0) > 0

  // Сигналы собеседника. Закрытая вкладка сразу завершает звонок.
  useEffect(() => {
    socket.on('call', handleEvent)
    window.addEventListener('pagehide', endCall)
    return () => {
      socket.off('call', handleEvent)
      window.removeEventListener('pagehide', endCall)
      endCall()
    }
  }, [handleEvent, endCall])

  useEffect(() => {
    if (!isWaiting) return
    // Прежние сообщения закрыли бы кнопки ответа.
    toast.dismiss()
    return startRingtone()
  }, [isWaiting])

  useEffect(() => {
    if (status !== 'ACTIVE') return
    const started = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => {
      clearInterval(timer)
      setSeconds(0)
    }
  }, [status])

  useEffect(() => {
    if (!notice) return
    toast(t(notice))
    clearNotice()
  }, [notice, clearNotice, t])

  if (!call) return null
  const { user, video } = call
  const name = user.fullName || user.username
  let text = t('Соединяем…')
  if (status === 'CALLING') text = t('Звоним…')
  if (status === 'RINGING') text = t(video ? 'Входящий видеозвонок' : 'Входящий аудиозвонок')
  if (status === 'ACTIVE') text = getDuration(seconds)

  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        className="direct flex h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none bg-[#0c1014] p-0 text-primary-foreground ring-0 sm:h-[min(860px,94dvh)] sm:max-w-[440px] sm:rounded-3xl"
      >
        {/* Собеседник: видео и звук */}
        <video
          ref={(el) => attach(el, remoteStream)}
          autoPlay
          playsInline
          aria-label={t('Видео собеседника')}
          className={cn('absolute inset-0 size-full object-cover', !hasRemoteVideo && 'opacity-0')}
        />
        {/* Моя камера */}
        {hasCamera && (
          <video
            ref={(el) => attach(el, localStream)}
            autoPlay
            muted
            playsInline
            aria-label={t('Моя камера')}
            className={cn(
              'absolute top-4 right-4 z-10 h-40 w-28 -scale-x-100 rounded-2xl bg-black object-cover shadow-lg',
              !cameraOn && 'invisible',
            )}
          />
        )}
        {/* Имя и состояние */}
        <div
          className={cn(
            'relative flex flex-1 flex-col items-center gap-3 px-6',
            hasRemoteVideo ? 'items-start pt-5 pr-36' : 'justify-center text-center',
          )}
        >
          {!hasRemoteVideo && (
            <Avatar className={cn('size-32', isWaiting && 'animate-pulse')}>
              {user.avatarId && <AvatarImage src={getMediaUrl(user.avatarId)} alt="" />}
              <AvatarFallback className="bg-white/15 text-5xl text-primary-foreground">
                {user.username.slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          )}
          <div className={cn('max-w-full', hasRemoteVideo && 'rounded-2xl bg-black/50 px-3 py-2')}>
            <DialogTitle className="truncate text-xl font-semibold">{name}</DialogTitle>
            <DialogDescription role="status" className="text-sm text-primary-foreground/80">
              {text}
            </DialogDescription>
          </div>
        </div>
        {/* Кнопки */}
        <footer className="relative flex shrink-0 items-center justify-center gap-5 px-4 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          {status !== 'RINGING' && (
            <Button
              type="button"
              variant="ghost"
              aria-label={t(micOn ? 'Выключить микрофон' : 'Включить микрофон')}
              className={roundStyle}
              disabled={!localStream}
              onClick={toggleMic}
            >
              {micOn ? <Mic className="size-6" /> : <MicOff className="size-6" />}
            </Button>
          )}
          {status !== 'RINGING' && hasCamera && (
            <Button
              type="button"
              variant="ghost"
              aria-label={t(cameraOn ? 'Выключить камеру' : 'Включить камеру')}
              className={roundStyle}
              onClick={toggleCamera}
            >
              {cameraOn ? <Video className="size-6" /> : <VideoOff className="size-6" />}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            aria-label={t(status === 'RINGING' ? 'Отклонить' : 'Завершить звонок')}
            className={cn(roundStyle, 'bg-[#e0245e] hover:bg-[#c01d50]')}
            onClick={endCall}
          >
            <PhoneOff className="size-6" />
          </Button>
          {status === 'RINGING' && (
            <Button
              type="button"
              variant="ghost"
              aria-label={t('Принять звонок')}
              className={cn(roundStyle, 'bg-[#1f8a3b] hover:bg-[#19722f]')}
              onClick={acceptCall}
            >
              {video ? <Video className="size-6" /> : <Phone className="size-6" />}
            </Button>
          )}
        </footer>
      </DialogContent>
    </Dialog>
  )
}
