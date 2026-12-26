// Пайвасти мустақими браузерҳо. Занг ва эфир ҳамин функсияҳоро истифода мебаранд.
const gatherTime = 2_000

// STUN ба браузер суроғаи берунаашро мегӯяд, бе он танҳо дар як шабака пайваст мешавад.
// shortcut: TURN нест, илова кардан лозим, агар шабакаҳо пайвасти рости якдигарро манъ кунанд.
export function createPeer() {
  return new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
}

// Тавсифро бо ҳамаи суроғаҳо мефиристем, барои ҳамин аввал ҷамъ шудани онҳоро мепоем.
export async function getDescription(peer: RTCPeerConnection) {
  if (peer.iceGatheringState !== 'complete') {
    await new Promise<void>((resolve) => {
      const wait = setTimeout(resolve, gatherTime)
      peer.onicegatheringstatechange = () => {
        if (peer.iceGatheringState !== 'complete') return
        clearTimeout(wait)
        resolve()
      }
    })
  }
  return JSON.stringify(peer.localDescription)
}

export function stopStream(stream: MediaStream | null) {
  for (const el of stream?.getTracks() ?? []) el.stop()
}

// Ҳамон потокро дубора гузорем, овоз канда мешавад. Барои ҳамин аввал месанҷем.
export function attachStream(video: HTMLVideoElement | null, stream: MediaStream | null) {
  if (video && video.srcObject !== stream) video.srcObject = stream
}
