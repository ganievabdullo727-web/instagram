# Кто за что отвечает

Чтобы не редактировать одни и те же файлы, каждый разработчик владеет своими функциями и указанными общими файлами. Правку чужой функции делает только её владелец: опишите ему, что нужно. Страницы по адресам перечислены в [карте страниц](pages.md), файлы сервера — в [карте сервера](backend.md).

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

Папки и файлы функций, которые ещё не созданы, принадлежат указанному владельцу после их появления. Владельцы не редактируют чужие `changes/NNN-*`, feature-модули и тесты.

`tz/discovery.md`, `tz/TZ.md`, `tz/features.md`, `tz/review.md` и файлы `gate-*.txt` — общая согласованная основа. Не меняйте их в одиночку. Предложение по изменению сначала согласуйте командой и заказчиком, затем повторите нужное ревью и ворота AW.

## Общие изменения без конфликтов

Заготовки сервера и запросов фронтенда для всех функций созданы один раз, 24 декабря. Дальше каждый файл меняет только его владелец.

1. Файлы `apps/backend/prisma/**`, `apps/backend/src/app.ts`, корневые конфиги и `packages/shared/src/index.ts` меняет только Dev 1. Остальные отправляют ему описание нужной правки.
2. Общую оболочку, `globals.css`, `components/ui`, `src/lib` и `src/store` меняет только Dev 1. Тему, локализацию и `apps/backend/src/server.ts` меняет только Dev 3.
3. Файлы внутри папки функции меняет только её владелец. Если задача требует изменить чужую функцию, сначала согласовать контракт с владельцем и оформить отдельную задачу.
4. Перед параллельной работой согласуйте API и типы. Не редактируйте общий файл одновременно в нескольких ветках. В каждый commit входят только файлы своего владельца и согласованные общие изменения.
5. После третьих ворот и зелёных проверок код идёт сразу в `main`, PR необязателен. Партнёры делают ревью после push, но не исправляют файлы автора напрямую. Автор вносит правки, Abdullo координирует проверку.

Исключение — этапы A и B из [промпта](prompt.md): там Abdullo правит общие документы и создаёт пустые страницы для всех.

Для каждой функции используйте локальную ветку `feature/NNN-name` и сначала пройдите нужные ворота по [процессу AW](workflow.md). Общее распределение и готовность сведены в [план шага 4](step-4.md).
