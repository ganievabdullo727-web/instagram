import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
try {
  writeFileSync('.env', 'POSTGRES_PASSWORD=' + randomBytes(24).toString('hex') + '\n', {
    mode: 0o600,
    flag: 'wx',
  })
  console.log('Создан .env')
} catch (e) {
  if (e.code !== 'EEXIST') throw e
  console.log('Существующий .env сохранён')
}
