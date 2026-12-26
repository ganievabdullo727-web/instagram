// 011 · Direct · Dev 3 · Daler
// Короткие собственные мелодии для заметок. Их играет сам браузер через Web Audio,
// поэтому чужих записей и прав на них здесь нет.
import type { NoteTrack } from '@instagram/shared'

interface Track {
  id: NoteTrack
  title: string
  mood: string
  // Длина одной доли в секундах.
  step: number
  wave: OscillatorType
  // Полутоны от ля малой октавы, null — пауза.
  melody: (number | null)[]
  bass: number[]
}

export const tracks: Track[] = [
  {
    id: 'morning',
    title: 'Утро в горах',
    mood: 'спокойная',
    step: 0.3,
    wave: 'triangle',
    melody: [15, 19, 22, 27, 22, 19, 15, null, 17, 20, 24, 27, 24, 20, 17, null],
    bass: [3, 3, 5, 5],
  },
  {
    id: 'neon',
    title: 'Неон',
    mood: 'электроника',
    step: 0.17,
    wave: 'sawtooth',
    melody: [12, 12, 24, 12, 19, 12, 22, 19, 8, 8, 20, 8, 15, 8, 17, 15],
    bass: [0, 0, 8, 8],
  },
  {
    id: 'rain',
    title: 'Дождь за окном',
    mood: 'грустная',
    step: 0.36,
    wave: 'sine',
    melody: [24, null, 19, 15, 24, null, 20, 17, 22, null, 19, 15, 20, 19, 15, null],
    bass: [0, 5, 3, 0],
  },
  {
    id: 'drive',
    title: 'Ночная дорога',
    mood: 'ритмичная',
    step: 0.2,
    wave: 'square',
    melody: [12, null, 15, 17, 19, null, 17, 15, 10, null, 14, 15, 17, null, 15, 14],
    bass: [0, 0, 10, 10],
  },
  {
    id: 'dream',
    title: 'Мечта',
    mood: 'нежная',
    step: 0.42,
    wave: 'sine',
    melody: [20, 24, 27, 32, 31, 27, 24, null, 17, 20, 24, 29, 27, 24, 20, null],
    bass: [8, 8, 5, 5],
  },
  {
    id: 'party',
    title: 'Вечеринка',
    mood: 'весёлая',
    step: 0.15,
    wave: 'square',
    melody: [15, 15, null, 19, 22, null, 19, 15, 20, 20, null, 24, 27, null, 24, 20],
    bass: [3, 3, 8, 8],
  },
]

let context: AudioContext | null = null
let timer: ReturnType<typeof setInterval> | undefined

// Одна нота с мягким началом и затуханием.
function playNote(
  audio: AudioContext,
  wave: OscillatorType,
  tone: number,
  at: number,
  time: number,
) {
  const source = audio.createOscillator()
  const volume = audio.createGain()
  source.type = wave
  source.frequency.value = 220 * 2 ** (tone / 12)
  const loud = wave === 'sine' || wave === 'triangle' ? 0.16 : 0.05
  volume.gain.setValueAtTime(0, at)
  volume.gain.linearRampToValueAtTime(loud, at + 0.02)
  volume.gain.exponentialRampToValueAtTime(0.0001, at + time)
  source.connect(volume).connect(audio.destination)
  source.start(at)
  source.stop(at + time)
}

export function stopTrack() {
  clearInterval(timer)
  void context?.close()
  context = null
}

// Играет мелодию по кругу, пока не вызвали stopTrack. Одновременно звучит только одна.
export function playTrack(id: NoteTrack) {
  stopTrack()
  const track = tracks.find((el) => el.id === id)
  if (!track || typeof AudioContext === 'undefined') return
  const audio = new AudioContext()
  context = audio
  let index = 0
  let next = audio.currentTime + 0.05
  // Ноты ставятся в очередь немного заранее, иначе ритм сбивался бы.
  const schedule = () => {
    while (next < audio.currentTime + 0.5) {
      const tone = track.melody[index % track.melody.length]
      if (tone !== null) playNote(audio, track.wave, tone, next, track.step * 1.8)
      if (index % 4 === 0) {
        const bass = track.bass[Math.floor(index / 4) % track.bass.length]
        playNote(audio, 'triangle', bass - 12, next, track.step * 3.6)
      }
      index += 1
      next += track.step
    }
  }
  schedule()
  timer = setInterval(schedule, 150)
}
