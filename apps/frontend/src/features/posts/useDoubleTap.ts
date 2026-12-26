'use client'

import { useState, type PointerEvent } from 'react'

interface Tap {
  mediaId: string
  pointerId: number
  pointerType: string
  time: number
  x: number
  y: number
}

const tapDelay = 350
const maxMovement = 12
const maxDistance = 24

// Ду бор зуд пахш кардани сурат = лайк. Свайп ва пахши дароз ҳисоб намешавад.
export function useDoubleTap(onDoubleTap?: () => void) {
  const [press, setPress] = useState<Tap | null>(null)
  const [firstTap, setFirstTap] = useState<Tap | null>(null)

  const handleCancel = () => {
    setPress(null)
    setFirstTap(null)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>, mediaId: string) => {
    if (!onDoubleTap) return
    const isMedia =
      event.target instanceof HTMLImageElement || event.target instanceof HTMLVideoElement
    if (!isMedia || !event.isPrimary || event.button !== 0) return handleCancel()
    setPress({
      mediaId,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      time: event.timeStamp,
      x: event.clientX,
      y: event.clientY,
    })
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>, mediaId: string) => {
    if (!press || !onDoubleTap) return
    const dx = event.clientX - press.x
    const dy = event.clientY - press.y
    const moved = dx * dx + dy * dy > maxMovement * maxMovement
    const held = event.timeStamp - press.time > tapDelay
    const samePress = press.pointerId === event.pointerId && press.mediaId === mediaId
    if (!samePress || moved || held) return handleCancel()

    setPress(null)
    // pointerId-и ду пахш фарқ карда метавонад, барои ҳамин файлро месанҷем.
    const sameFile = firstTap?.mediaId === mediaId && firstTap.pointerType === press.pointerType
    if (!sameFile || press.time - firstTap.time > tapDelay) return setFirstTap(press)

    const x = press.x - firstTap.x
    const y = press.y - firstTap.y
    if (x * x + y * y > maxDistance * maxDistance) return setFirstTap(press)

    setFirstTap(null)
    onDoubleTap()
  }

  return { handleCancel, handlePointerDown, handlePointerUp }
}
