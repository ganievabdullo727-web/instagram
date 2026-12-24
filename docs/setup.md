# Запуск проекта

## Требования

- Git
- Node.js 24 и npm
- Docker Desktop

## Первый запуск

Из папки репозитория выполните:

```sh
npm ci
node scripts/env.mjs
docker compose up -d --wait db
npm run db:generate
npm run db:deploy
npm run db:check
npm run aw -- doctor
npm run dev
```

Откройте:

- Веб-клиент: `http://127.0.0.1:3000`
- Проверка API: `http://127.0.0.1:4000/health`

Для остановки приложений нажмите `Ctrl+C`, базу остановите командой `docker compose stop db`.

## Переменные и база

`node scripts/env.mjs` создаёт локальный `.env` со случайным паролем и сохраняет уже существующий файл. `.env` не добавляйте в Git и не отправляйте в чат.

Если порт `5432` занят, добавьте в корневой `.env` строку `POSTGRES_PORT=55432` и запустите базу снова. Для рабочего компьютера тимлида настроен порт `55432`. У каждого разработчика свой локальный том PostgreSQL. Не меняйте пароль уже созданной базы только в `.env`.

## Проверки

```sh
npm run check
```

Для браузерных сценариев установите Chromium один раз и запустите Playwright:

```sh
npx playwright install chromium
API_URL=http://127.0.0.1:4100 npm run build
API_URL=http://127.0.0.1:4100 npm run e2e
```

Next.js сохраняет адрес API во время сборки. Для E2E нужен порт 4100 при сборке и запуске. Для обычного локального запуска пересоберите проект с портом 4000.

Если на компьютере установлен Google Chrome, можно использовать `PW_CHANNEL=chrome npm run e2e`. Для E2E должны быть свободны порты `3100` и `4100`.
