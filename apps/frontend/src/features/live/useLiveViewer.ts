'use client'

// Бинанда: ба эфир медарояд, видеоро мегирад.
import { useEffect, useState } from 'react'
import type { LiveSignalEvent } from '@instagram/shared'
import { socket } from '@/features/notifications/live-events'
import { createPeer, getDescription } from '@/lib/webrtc'
import { sendSignal } from './live.api'

export function useLiveViewer(liveId: string) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [status, setStatus] = useState<'loading' | 'live' | 'ended' | 'full'>('loading')

  useEffect(() => {
    let peer: RTCPeerConnection | null = null

    const answer = async (offer: string) => {
      peer?.close()
      const next = createPeer()
      peer = next
      next.ontrack = ({ streams }) => {
        setStream(streams[0])
        setStatus('live')
      }
      await next.setRemoteDescription(JSON.parse(offer))
      await next.setLocalDescription(await next.createAnswer())
      const data = await getDescription(next)
      if (peer === next) sendSignal({ liveId, kind: 'ANSWER', data })
    }

    const handleSignal = async (event: LiveSignalEvent) => {
      if (event.liveId !== liveId) return
      if (event.kind === 'END') setStatus('ended')
      if (event.kind === 'FULL') setStatus('full')
      if (event.kind !== 'OFFER' || !event.data) return
      try {
        await answer(event.data)
      } catch {
        peer?.close()
      }
    }
    const handleJoin = () => sendSignal({ liveId, kind: 'JOIN' })
    socket.on('live', handleSignal)
    // Алоқа барқарор шуд — аз нав медароем.
    socket.on('connect', handleJoin)
    if (socket.connected) handleJoin()
    else socket.connect()
    return () => {
      socket.off('live', handleSignal)
      socket.off('connect', handleJoin)
      sendSignal({ liveId, kind: 'LEAVE' })
      peer?.close()
    }
  }, [liveId])

  return { stream, status }
}
