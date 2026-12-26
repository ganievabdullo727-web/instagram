// 011 · Direct · Dev 3 · Daler
// Эффекты камеры. Кадр рисуется на canvas, поэтому в снимок попадает ровно то, что видно.

export const frameWidth = 720
export const frameHeight = 1280

type Paint = (picture: CanvasRenderingContext2D, time: number) => void

export interface CameraEffect {
  id: string
  title: string
  icon: string
  // Цветовой фильтр canvas и рисунок поверх кадра.
  filter?: string
  // Тот же фильтр числами для Safari на iPhone: там у canvas нет filter. По четыре числа на красный,
  // зелёный и синий: доли трёх исходных цветов и добавка.
  colors?: number[]
  paint?: Paint
  // Размер клетки для мозаики.
  pixel?: number
}

function fillGradient(picture: CanvasRenderingContext2D, colors: string[]) {
  const gradient = picture.createLinearGradient(0, 0, 0, frameHeight)
  for (const [index, el] of colors.entries()) {
    gradient.addColorStop(index / (colors.length - 1), el)
  }
  picture.fillStyle = gradient
  picture.fillRect(0, 0, frameWidth, frameHeight)
}

// Знаки плывут снизу вверх, каждый со своей скоростью и местом.
function drawRising(picture: CanvasRenderingContext2D, signs: string[], time: number) {
  picture.textAlign = 'center'
  for (let index = 0; index < 16; index++) {
    const speed = 90 + (index % 5) * 35
    const way = frameHeight + 160
    const y = way - ((time * speed + index * 173) % way) - 40
    const x = ((index * 211) % frameWidth) + Math.sin(time * 1.5 + index) * 24
    picture.font = `${44 + (index % 4) * 16}px sans-serif`
    picture.fillText(signs[index % signs.length], x, y)
  }
}

export const effects: CameraEffect[] = [
  { id: 'none', title: 'Без эффекта', icon: '⚪' },
  {
    id: 'mono',
    title: 'Чёрно-белый',
    icon: '🎞️',
    filter: 'grayscale(1) contrast(1.25)',
    colors: [0.27, 0.89, 0.09, -31.88, 0.27, 0.89, 0.09, -31.88, 0.27, 0.89, 0.09, -31.88],
  },
  {
    id: 'sunset',
    title: 'Закат',
    icon: '🌅',
    filter: 'saturate(1.4) contrast(1.05)',
    colors: [1.38, -0.3, -0.03, -6.38, -0.09, 1.17, -0.03, -6.38, -0.09, -0.3, 1.44, -6.38],
    paint: (picture) =>
      fillGradient(picture, ['rgba(255,94,58,.35)', 'rgba(255,149,0,.1)', 'rgba(175,82,222,.4)']),
  },
  {
    id: 'ice',
    title: 'Лёд',
    icon: '❄️',
    filter: 'saturate(.7) brightness(1.12) hue-rotate(15deg)',
    colors: [0.79, 0.11, 0.21, 0, 0.11, 1.05, -0.03, 0, -0.08, 0.4, 0.8, 0],
    paint: (picture, time) => {
      fillGradient(picture, ['rgba(90,200,250,.3)', 'rgba(255,255,255,.05)', 'rgba(0,122,255,.3)'])
      drawRising(picture, ['❄️', '❅'], time)
    },
  },
  {
    id: 'neon',
    title: 'Неон',
    icon: '⚡',
    filter: 'saturate(2.6) contrast(1.35) hue-rotate(290deg)',
    colors: [1.93, 2.47, -3.05, -44.63, -0.44, 0.85, 0.94, -44.63, 2.63, -2.25, 0.97, -44.63],
  },
  {
    id: 'hearts',
    title: 'Сердечки',
    icon: '❤️',
    filter: 'saturate(1.2) brightness(1.05)',
    colors: [1.22, -0.15, -0.02, 0, -0.04, 1.11, -0.02, 0, -0.04, -0.15, 1.24, 0],
    paint: (picture, time) => drawRising(picture, ['❤️', '💖', '💕'], time),
  },
  {
    id: 'party',
    title: 'Праздник',
    icon: '🎉',
    paint: (picture, time) => drawRising(picture, ['🎉', '✨', '⭐', '🎈'], time),
  },
  {
    id: 'film',
    title: 'Плёнка',
    icon: '📽️',
    filter: 'sepia(.65) contrast(1.1) brightness(.95)',
    colors: [0.63, 0.52, 0.13, -12.11, 0.24, 0.83, 0.11, -12.11, 0.18, 0.36, 0.45, -12.11],
    paint: (picture) => {
      picture.fillStyle = 'rgba(0,0,0,.9)'
      picture.fillRect(0, 0, 64, frameHeight)
      picture.fillRect(frameWidth - 64, 0, 64, frameHeight)
      picture.fillStyle = 'rgba(255,255,255,.85)'
      for (let y = 20; y < frameHeight; y += 80) {
        picture.fillRect(18, y, 28, 40)
        picture.fillRect(frameWidth - 46, y, 28, 40)
      }
    },
  },
  { id: 'pixel', title: 'Пиксели', icon: '👾', pixel: 18 },
]

// Вписывает источник с обрезкой краёв, как object-cover.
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

// Текст на тёмной подложке, перенос по словам.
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

// Считает новый цвет каждой точки. Значения вне 0–255 canvas обрезает сам.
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

// Один кадр: исходная картинка, эффект и текст.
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
