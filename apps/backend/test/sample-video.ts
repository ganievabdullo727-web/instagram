import {
  BufferTarget,
  EncodedAudioPacketSource,
  EncodedPacket,
  EncodedVideoPacketSource,
  MovOutputFormat,
  Mp4OutputFormat,
  Output,
  WebMOutputFormat,
} from 'mediabunny'

// 013 · Dev 3 · Daler. Настоящее видео для тестов: один розовый кадр VP9, 64 на 64.
const frame = Buffer.from(
  'gkmDQkAD8AP2BjgkHBg6AAAgQABrQ///noWKnz2MkV0FtKyqkNK3r0noAGQu4HVvIIaH//a1H+SO9j9QhTWCkUXt9eEiuNOz5HjkmzpGGzrD6Nv///8Wk/////8Hkhz1SAA=',
  'base64',
)

const formats = {
  mp4: new Mp4OutputFormat(),
  mov: new MovOutputFormat(),
  webm: new WebMOutputFormat(),
}

// Каждый кадр длится одну секунду, поэтому число кадров равно длительности.
export async function createVideo(seconds: number, type: keyof typeof formats = 'mp4') {
  const target = new BufferTarget()
  const output = new Output({ format: formats[type], target })
  const source = new EncodedVideoPacketSource('vp9')
  output.addVideoTrack(source)
  await output.start()
  for (let second = 0; second < seconds; second++) {
    await source.add(new EncodedPacket(frame, 'key', second, 1), {
      decoderConfig: { codec: 'vp09.00.10.08', codedWidth: 64, codedHeight: 64 },
    })
  }
  await output.finalize()
  if (!target.buffer) throw new Error('Видео не создано')
  return Buffer.from(target.buffer)
}

// Тишина Opus: пакет длится 20 мс. Так записывает голос и браузер.
export async function createVoice(seconds: number, type: 'mp4' | 'webm' = 'mp4') {
  const target = new BufferTarget()
  const output = new Output({ format: formats[type], target })
  const source = new EncodedAudioPacketSource('opus')
  output.addAudioTrack(source)
  await output.start()
  const silence = Buffer.from([0xf8, 0xff, 0xfe])
  for (let index = 0; index < seconds * 50; index++) {
    await source.add(new EncodedPacket(silence, 'key', index / 50, 0.02), {
      decoderConfig: { codec: 'opus', numberOfChannels: 1, sampleRate: 48_000 },
    })
  }
  await output.finalize()
  if (!target.buffer) throw new Error('Голос не создан')
  return Buffer.from(target.buffer)
}

// Пустой блок free разрешён в MP4 и не меняет видео. Так файл получает точный размер.
export function resizeVideo(video: Buffer, size: number) {
  const free = Buffer.alloc(size - video.length)
  free.writeUInt32BE(free.length, 0)
  free.write('free', 4)
  return Buffer.concat([video, free])
}

// Записывает в заголовки MP4 длительность в одну секунду, сами кадры не трогает.
export function hideDuration(video: Buffer) {
  const fake = Buffer.from(video)
  const movie = fake.indexOf('mvhd')
  const track = fake.indexOf('tkhd')
  const media = fake.indexOf('mdhd')
  fake.writeUInt32BE(fake.readUInt32BE(movie + 16), movie + 20)
  fake.writeUInt32BE(fake.readUInt32BE(movie + 16), track + 24)
  fake.writeUInt32BE(fake.readUInt32BE(media + 16), media + 20)
  return fake
}
