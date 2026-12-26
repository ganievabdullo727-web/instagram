import { createServer } from 'node:http'
import { app } from './app.js'
import { startDirectEvents } from './modules/direct/direct.events.js'
import { startLiveEvents } from './modules/live/live.events.js'
import { startEvents } from './modules/notifications/notifications.events.js'

const port = Number(process.env.PORT ?? '4000')
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT должен быть целым числом от 1 до 65535.')
}
const server = createServer(app)
const io = startEvents(server)
startDirectEvents(io)
startLiveEvents(io)

// Дар Vercel серверро худи платформа сар мекунад, ба он танҳо export лозим.
if (!process.env.VERCEL) {
  server.listen(port, '127.0.0.1', () => {
    console.log(`API доступен на http://127.0.0.1:${port}/health`)
  })
}

export default server
