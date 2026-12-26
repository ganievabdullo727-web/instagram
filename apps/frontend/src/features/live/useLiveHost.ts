'use client'

// Соҳиби эфир: камера, ва ба ҳар бинанда як пайвасти алоҳида.
import { useEffect, useRef, useState } from 'react'
import type { Live, LiveSignalEvent } from '@instagram/shared'
import { socket } from '@/features/notifications/live-events'
import { errorMessages } from '@/lib/error-messages'
import { createPeer, getDescription, stopStream } from '@/lib/webrtc'
import { sendSignal, startLive } from './live.api'

export function useLiveHost() {
  const [live, setLive] = useState<Live | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  // Пайвастҳо аз рӯи ID-и бинанда.
  const peers = useRef(new Map<string, RTCPeerConnection>())

  useEffect(() => {
    if (!live || !stream) return
    const liveId = live.id
    const connections = peers.current

    // Бинанда даромад: ба ӯ видеоро пешниҳод мекунем.
    const connect = async (userId: string) => {
      connections.get(userId)?.close()
      const peer = createPeer()
      connections.set(userId, peer)
      for (const el of stream.getTracks()) peer.addTrack(el, stream)
      peer.onconnectionstatechange = () => {
        if (peer.connectionState !== 'failed') return
        peer.close()
        if (connections.get(userId) === peer) connections.delete(userId)
      }
      await peer.setLocalDescription(await peer.createOffer())
      const data = await getDescription(peer)
      sendSignal({ liveId, kind: 'OFFER', to: userId, data })
    }

    const handleSignal = async (event: LiveSignalEvent) => {
      if (event.liveId !== liveId) return
      if (event.kind === 'END') {
        setLive(null)
        setStream(null)
        setMessage('Связь прервалась, эфир завершён.')
      }
      if (!event.user) return
      try {
        if (event.kind === 'JOIN') await connect(event.user.id)
        if (event.kind === 'ANSWER' && event.data)
          await connections.get(event.user.id)?.setRemoteDescription(JSON.parse(event.data))
      } catch {
        connections.get(event.user.id)?.close()
        connections.delete(event.user.id)
      }
    }
    // Алоқа барқарор шуд — ба эфири худ аз нав медароем.
    const handleJoin = () => sendSignal({ liveId, kind: 'JOIN' })
    socket.on('live', handleSignal)
    socket.on('connect', handleJoin)
    if (socket.connected) handleJoin()
    else socket.connect()
    return () => {
      socket.off('live', handleSignal)
      socket.off('connect', handleJoin)
      sendSignal({ liveId, kind: 'LEAVE' })
      for (const el of connections.values()) el.close()
      connections.clear()
      stopStream(stream)
    }
  }, [live, stream])

  const start = async (title: string) => {
    if (saving) return
    setSaving(true)
    setMessage('')
    let media: MediaStream
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { facingMode: 'user', width: { ideal: 720 } },
      })
    } catch {
      setSaving(false)
      return setMessage('Нет доступа к камере или микрофону.')
    }
    const result = await startLive(title)
    setSaving(false)
    if (typeof result === 'string') {
      stopStream(media)
      return setMessage(errorMessages[result])
    }
    setStream(media)
    setLive(result)
  }

  const stop = () => {
    setLive(null)
    setStream(null)
    setMessage('Эфир завершён.')
  }

  return { live, stream, saving, message, start, stop }
}
