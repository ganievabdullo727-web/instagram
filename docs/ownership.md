# Кто за что отвечает

Карта показывает, кто лучше знает каждую часть. Она ничего не запрещает: любой разработчик может менять любой файл. Страницы по адресам перечислены в [карте страниц](pages.md), файлы сервера — в [карте сервера](backend.md).

## Распределение функций

| Разработчик | Участник         | Функции                                                           | Задачи | Критерии | Баллы сложности |
| ----------- | ---------------- | ----------------------------------------------------------------- | -----: | -------: | --------------: |
| Dev 1       | Abdullo · тимлид | 001–005, 014 · аккаунт, профиль, доступ, поиск, запуск, интерфейс |     50 |       61 |              64 |
| Dev 2       | Murod            | 006–010 · посты, лента, Explore, Stories/Reels, Seed              |     45 |       57 |              53 |
| Dev 3       | Daler            | 011–013, 015 · Direct, события, медиа, язык/тема                  |     32 |       44 |              48 |

Функция 014 перешла от Daler к Abdullo, поэтому у Abdullo больше всего работы. Баллы сложности не включают требования R-049–R-058. Abdullo дополнительно координирует ревью.

## Границы файлов

### Dev 1 · Abdullo

- Функции и документы: `changes/001-*` — `changes/005-*`, `changes/014-*`.
- Frontend- и backend-модули аккаунта, профиля, прав, поиска и запуска вместе с их тестами: `features/account`, `features/profile`, `features/access`, `features/search`, `apps/backend/src/modules/account`, `profile`, `access`, `search`.
- Общая оболочка: `apps/frontend/src/features/interface/**`, `app/layout.tsx`, `app/globals.css`, `app/not-found.tsx`, `app/error.tsx`, `app/loading.tsx`.
- Общее для интерфейса: `apps/frontend/src/components/ui/**`, `components.json`, `next.config.ts`, `vitest.config.mts`, `src/lib/**`, `src/store/**`.
- Общая схема и подключение API: `apps/backend/prisma/**`, `apps/backend/src/app.ts`, `apps/backend/src/check-db.ts`, `apps/backend/src/database-url.ts`, `apps/backend/src/lib/**`, `apps/backend/test/health.test.ts`.
- Общие настройки: корневые и workspace `package.json`, `package-lock.json`, TypeScript/ESLint/Prettier/Playwright-конфиги, `scripts/**`, `docker-compose.yml`, `.github/workflows/**`, `.husky/**`, `AGENTS.md`, `CLAUDE.md`, `.mcp.json`, `.codex/**`, `.agents/**`, `.claude/**`, `workflow.config.json`.
- Общий экспорт типов `packages/shared/src/index.ts`, коды ошибок `packages/shared/src/errors.ts` и типы функций 001–005, 014.
- Общая документация: корневой `README.md`, все индексы `README.md`, `docs/**`, кроме документов отдельных функций. Снимки в `docs/samples/NNN/` добавляет владелец функции.

### Dev 2 · Murod

- Функции и документы: `changes/006-*` — `changes/010-*`.
- Frontend- и backend-модули постов, ленты, Explore, Stories/Reels и демонстрационных данных вместе с их тестами: `features/posts`, `features/feed`, `features/explore`, `features/stories-reels`, `apps/backend/src/modules/posts`, `feed`, `explore`, `stories-reels`, `seed`.
- Файл `apps/backend/prisma/seed.ts` лежит в папке Abdullo. Подключение согласуйте с Abdullo.
- Главная страница и её тесты: `apps/frontend/src/app/page.tsx`, `apps/frontend/src/app/page.test.tsx`, `e2e/start.spec.ts`.
- Типы функций 006–010 в `packages/shared/src/`.

### Dev 3 · Daler

- Функции и документы: `changes/011-*` — `changes/013-*`, `changes/015-*`.
- Frontend- и backend-модули Direct, уведомлений, медиа и предпочтений вместе с их тестами: `features/direct`, `features/notifications`, `features/media`, `features/preferences`, `apps/backend/src/modules/direct`, `notifications`, `media`.
- События, тема и язык: `apps/backend/src/server.ts`, `apps/frontend/src/features/preferences/theme.css`, локализация. Abdullo подключает `theme.css` в `globals.css` одной строкой.
- Типы функций 011–013, 015 в `packages/shared/src/`.

`tz/discovery.md`, `tz/TZ.md`, `tz/features.md`, `tz/review.md` и файлы `gate-*.txt` — общая согласованная основа. Не меняйте их в одиночку. Предложение по изменению сначала согласуйте командой и заказчиком, затем повторите нужное ревью и ворота AW.

## Общие изменения без конфликтов

1. Перед работой: `git pull --rebase origin main`. Перед push: `npm run check`.
2. Отправляйте маленькими частями сразу в `main`. PR и отдельная ветка не обязательны.
3. Меняете чужую часть — напишите об этом в тексте commit.
4. Применённые миграции не переписывайте, добавляйте новую.
