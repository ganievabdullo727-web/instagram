// 011 · Direct · Dev 3 · Daler
// Кадри камераро дар canvas мекашад: сурат, эффект, матн ва коллаж.
import { frameHeight, frameWidth, type CameraEffect } from './camera-effects'

// Суратро мисли object-cover ҷой мекунад, канораҳо бурида мешаванд.
export function drawCover(
  picture: CanvasRenderingContext2D,
  source: CanvasImageSource,
  size: { width: number; height: number },
  box = { x: 0, y: 0, width: frameWidth, height: frameHeight },
) {
  const scale = Math.max(box.width / size.width, box.height / size.height)
  const width = box.width / scale
  const height = box.height / scale
  picture.drawImage(
    source,
    (size.width - width) / 2,
    (size.height - height) / 2,
    width,
    height,
    box.x,
    box.y,
    box.width,
    box.height,
  )
}

export function createFrame() {
  const canvas = document.createElement('canvas')
  canvas.width = frameWidth
  canvas.height = frameHeight
  return canvas
}

// Матн дар фони торик, калима ба сатри дигар мегузарад.
function drawText(picture: CanvasRenderingContext2D, text: string) {
  picture.font = '600 52px sans-serif'
  picture.textAlign = 'center'
  picture.textBaseline = 'middle'
  let lines = ['']
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1]
    const joined = last ? last + ' ' + word : word
    if (picture.measureText(joined).width < frameWidth - 160)
      lines = [...lines.slice(0, -1), joined]
    else lines = [...lines, word]
  }
  const top = frameHeight * 0.42 - (lines.length * 72) / 2
  for (const [index, el] of lines.filter((item) => item !== '').entries()) {
    const width = Math.min(picture.measureText(el).width + 48, frameWidth - 60)
    const y = top + index * 76
    picture.fillStyle = 'rgba(0,0,0,.6)'
    picture.beginPath()
    picture.roundRect((frameWidth - width) / 2, y - 38, width, 74, 20)
    picture.fill()
    picture.fillStyle = '#fff'
    picture.fillText(el, frameWidth / 2, y, frameWidth - 100)
  }
}

// Ранги нави ҳар нуқтаро меёбад. Аз 0–255 берунро худи canvas мебурад.
function paintColors(picture: CanvasRenderingContext2D, colors: number[]) {
  const image = picture.getImageData(0, 0, frameWidth, frameHeight)
  const { data } = image
  const [rr, rg, rb, r0, gr, gg, gb, g0, br, bg, bb, b0] = colors
  for (let index = 0; index < data.length; index += 4) {
    const red = data[index]
    const green = data[index + 1]
    const blue = data[index + 2]
    data[index] = red * rr + green * rg + blue * rb + r0
    data[index + 1] = red * gr + green * gg + blue * gb + g0
    data[index + 2] = red * br + green * bg + blue * bb + b0
  }
  picture.putImageData(image, 0, 0)
}

// Як кадр: сурат, эффект ва матн.
export function drawFrame(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  size: { width: number; height: number },
  options: { mirror: boolean; effect: CameraEffect; text: string; time: number },
) {
  const picture = canvas.getContext('2d')
  if (!picture || size.width === 0) return
  const { mirror, effect, text, time } = options
  const hasFilter = typeof picture.filter === 'string'
  picture.save()
  if (hasFilter) picture.filter = effect.filter ?? 'none'
  if (mirror) {
    picture.translate(frameWidth, 0)
    picture.scale(-1, 1)
  }
  drawCover(picture, source, size)
  picture.restore()
  if (!hasFilter && effect.colors) paintColors(picture, effect.colors)

  if (effect.pixel) {
    const width = Math.round(frameWidth / effect.pixel)
    const height = Math.round(frameHeight / effect.pixel)
    picture.save()
    picture.imageSmoothingEnabled = false
    picture.drawImage(canvas, 0, 0, frameWidth, frameHeight, 0, 0, width, height)
    picture.drawImage(canvas, 0, 0, width, height, 0, 0, frameWidth, frameHeight)
    picture.restore()
  }
  picture.save()
  effect.paint?.(picture, time)
  if (text.trim()) drawText(picture, text.trim())
  picture.restore()
}

export const collageSize = 4

// Аз чор снимок якто мекунем: ду сутун, ду сатр.
export function createCollage(shots: HTMLCanvasElement[]) {
  const result = createFrame()
  const picture = result.getContext('2d')
  const width = frameWidth / 2
  const height = frameHeight / 2
  for (const [index, el] of shots.entries()) {
    const box = { x: (index % 2) * width, y: Math.floor(index / 2) * height, width, height }
    if (picture) drawCover(picture, el, el, box)
  }
  return result
}
