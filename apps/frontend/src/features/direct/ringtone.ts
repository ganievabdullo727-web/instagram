// 011 · Direct · Dev 3 · Daler. Гудок звонка: два коротких тона каждые две секунды, без звукового файла.
// Браузер может не дать звук, пока на странице ничего не нажимали. Тогда звонок виден, но не слышен.
export function startRingtone() {
  if (typeof AudioContext === 'undefined') return () => {}
  const audio = new AudioContext()
  const play = () => {
    for (const [index, tone] of [523, 659].entries()) {
      const start = audio.currentTime + index * 0.25
      const sound = audio.createOscillator()
      const volume = audio.createGain()
      sound.frequency.value = tone
      volume.gain.setValueAtTime(0.12, start)
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.22)
      sound.connect(volume).connect(audio.destination)
      sound.start(start)
      sound.stop(start + 0.24)
    }
  }
  play()
  const timer = setInterval(play, 2000)
  return () => {
    clearInterval(timer)
    void audio.close()
  }
}
