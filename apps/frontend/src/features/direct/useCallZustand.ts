// 011 · Direct · Dev 3 · Daler
// Занг барои тамоми вкладка якто аст, барои ҳамин дар Zustand меистад: аз чат сар мешавад, тиреза
// дар ҳар саҳифа намоён аст. Овоз ва видео бо WebRTC рост байни браузерҳо меравад.
import { create } from 'zustand'
import { createPeer, getDescription, stopStream } from '@/lib/webrtc'
import { getMedia, lost, noMedia, sendCall, type Call, type CallZustand } from './call'

const ringTime = 35_000
const connectTime = 20_000
let connection: RTCPeerConnection | null = null
let timer: ReturnType<typeof setTimeout> | undefined

const empty = { call: null, localStream: null, remoteStream: null, micOn: true, cameraOn: true }

export const useCallZustand = create<CallZustand>((set, get) => {
  // Камера, микрофон ва пайвастро мепӯшад.
  const finish = (notice = '') => {
    clearTimeout(timer)
    stopStream(get().localStream)
    connection?.close()
    connection = null
    set({ ...empty, notice })
  }

  const isCurrent = (call: Call) => get().call?.id === call.id

  const connect = (call: Call) => {
    const peer = createPeer()
    connection = peer
    peer.ontrack = ({ streams }) => set({ remoteStream: streams[0] })
    peer.onconnectionstatechange = () => {
      if (connection !== peer) return
      if (peer.connectionState === 'connected') {
        clearTimeout(timer)
        set({ call: { ...call, status: 'ACTIVE' } })
      }
      if (peer.connectionState === 'failed') {
        sendCall(call, 'END')
        finish('Связь прервалась.')
      }
    }
    return peer
  }

  const addTracks = (peer: RTCPeerConnection) => {
    const stream = get().localStream
    for (const el of stream?.getTracks() ?? []) if (stream) peer.addTrack(el, stream)
  }

  // Мо занг задем, ӯ бардошт: пайвастро пешниҳод мекунем.
  const sendOffer = async (call: Call) => {
    const peer = connect(call)
    addTracks(peer)
    // Камераи худамон нест, вале ҳамсӯҳбатро дидан мехоҳем.
    const hasCamera = (get().localStream?.getVideoTracks().length ?? 0) > 0
    if (call.video && !hasCamera) peer.addTransceiver('video', { direction: 'recvonly' })
    await peer.setLocalDescription(await peer.createOffer())
    const data = await getDescription(peer)
    if (connection === peer) sendCall(call, 'OFFER', data)
  }

  const sendAnswer = async (call: Call, data: string) => {
    const peer = connect(call)
    await peer.setRemoteDescription(JSON.parse(data))
    addTracks(peer)
    await peer.setLocalDescription(await peer.createAnswer())
    const answer = await getDescription(peer)
    if (connection === peer) sendCall(call, 'ANSWER', answer)
  }

  const waitConnection = (call: Call) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      sendCall(call, 'END')
      finish(lost)
    }, connectTime)
  }

  return {
    ...empty,
    notice: '',

    startCall: async (conversationId, user, video) => {
      if (get().call) return
      // Бе HTTPS браузер микрофон намедиҳад.
      if (!navigator.mediaDevices) return set({ notice: noMedia })
      const id = crypto.randomUUID()
      const call: Call = { id, conversationId, user, video, status: 'CALLING' }
      set({ call, notice: '' })
      const localStream = await getMedia(video)
      // То браузер иҷозат пурсид, занг бекор шуда метавонист.
      if (!isCurrent(call)) return stopStream(localStream)
      if (!localStream) return finish(noMedia)
      set({ localStream })
      sendCall(call, 'RING')
      timer = setTimeout(() => {
        sendCall(call, 'END')
        finish('Собеседник не отвечает.')
      }, ringTime)
    },

    acceptCall: async () => {
      const ringing = get().call
      if (ringing?.status !== 'RINGING') return
      const call: Call = { ...ringing, status: 'CONNECTING' }
      clearTimeout(timer)
      set({ call })
      const localStream = navigator.mediaDevices ? await getMedia(call.video) : null
      if (!isCurrent(call)) return stopStream(localStream)
      if (!localStream) {
        sendCall(call, 'DECLINE')
        return finish(noMedia)
      }
      set({ localStream })
      sendCall(call, 'ACCEPT')
      waitConnection(call)
    },

    endCall: () => {
      const { call } = get()
      if (!call) return
      sendCall(call, call.status === 'RINGING' ? 'DECLINE' : 'END')
      finish()
    },

    handleEvent: async (event) => {
      const { call } = get()
      const { callId: id, conversationId, user, video, kind, data } = event
      if (kind === 'RING') {
        const next: Call = { id, conversationId, user, video, status: 'RINGING' }
        if (call) return sendCall(next, 'BUSY')
        set({ call: next, notice: '' })
        timer = setTimeout(() => finish('Пропущенный звонок.'), ringTime)
        return
      }
      if (!call || call.id !== id || call.conversationId !== conversationId) return
      if (kind === 'TAKEN') {
        if (call.status === 'RINGING') finish()
        return
      }
      if (kind === 'END') return finish('Звонок завершён.')
      if (kind === 'DECLINE') return finish('Собеседник отклонил звонок.')
      if (kind === 'UNAVAILABLE') return finish('Собеседник сейчас не в сети.')
      if (kind === 'BUSY') {
        // Дар вкладкаи дигари ҳамсӯҳбат ҳам занг рафта метавонист.
        sendCall(call, 'END')
        return finish('Собеседник уже разговаривает.')
      }
      try {
        if (kind === 'ACCEPT' && call.status === 'CALLING') {
          const next: Call = { ...call, status: 'CONNECTING' }
          set({ call: next })
          waitConnection(next)
          await sendOffer(next)
        }
        if (kind === 'OFFER' && data && !connection) await sendAnswer(call, data)
        if (kind === 'ANSWER' && data) await connection?.setRemoteDescription(JSON.parse(data))
      } catch {
        if (!isCurrent(call)) return
        sendCall(call, 'END')
        finish(lost)
      }
    },

    toggleMic: () => {
      const micOn = !get().micOn
      for (const el of get().localStream?.getAudioTracks() ?? []) el.enabled = micOn
      set({ micOn })
    },

    toggleCamera: () => {
      const cameraOn = !get().cameraOn
      for (const el of get().localStream?.getVideoTracks() ?? []) el.enabled = cameraOn
      set({ cameraOn })
    },

    clearNotice: () => set({ notice: '' }),
  }
})
