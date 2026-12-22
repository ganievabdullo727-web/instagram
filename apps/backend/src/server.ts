import { app } from './app.js'

const port = Number(process.env.PORT ?? '4000')
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT должен быть целым числом от 1 до 65535.')
}
app.listen(port, '127.0.0.1', () => {
  console.log(`API доступен на http://127.0.0.1:${port}/health`)
})
