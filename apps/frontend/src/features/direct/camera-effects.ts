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
