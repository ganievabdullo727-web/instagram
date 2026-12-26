# Instagram

**Учебный fullstack-проект · экзаменационная работа**

> **Dev 1 · Abdullo** — [ревью и карта кода](docs/dev1-review.md). В 014 собрана навигация, в 001 подключены аккаунты, в 002 профили, в 003 подписки и заявки. Проверки, которые требуют других модулей, перечислены в ревью.
> Команда: Abdullo (Dev 1), Murod (Dev 2) и Daler (Dev 3). [Зависимости Dev 2](docs/dev2-dependencies.md). Текущие владельцы и ограничения по файлам собраны в [плане команды](docs/step-4.md) и [карте владения](docs/ownership.md).

| Команда                 | Масштаб                                | Цель                                                |
| ----------------------- | -------------------------------------- | --------------------------------------------------- |
| Abdullo · Murod · Daler | 15 функций · 6 / 5 / 4 · 58 требований | Рабочие сценарии Instagram на компьютере и телефоне |

## Сайт

<https://instagram-team.vercel.app> — Next.js и Express в одном проекте Vercel ([vercel.json](vercel.json)), база Neon, файлы в закрытом Vercel Blob ([media.storage.ts](apps/backend/src/modules/media/media.storage.ts)). Выкладка из корня: `npx vercel deploy --prod`. Локальный запуск не изменился.

Ограничение: события в реальном времени доходят только между вкладками на одном экземпляре функции; для нескольких экземпляров нужен общий адаптер Socket.IO.

## Начните здесь

- [Краткий обзор требований и ТЗ](tz/README.md)
- [Архитектура и карта файлов](docs/README.md)
- [Функции и их документы](changes/README.md)
- [План команды и текущие согласования](docs/step-4.md#согласования-после-обновления-тз)
- [Образцы для 54 состояний экранов](docs/samples/README.md#как-читать-карту-состояний)
- [Матрица приёмки](docs/acceptance.md)
- [Порядок работы](docs/workflow.md)
- [Кто какую страницу делает](docs/pages.md)
- [Публикации 006](apps/frontend/src/features/posts) — создание в `/create`, просмотр и меню автора в `/p/[postId]`.
- [Кто какой файл сервера пишет](docs/backend.md)
- [Правила кода](docs/code-rules.md) — прочтите до первой строки кода
- [Промпт для ИИ-помощника](docs/prompt.md)
- [Список снимков-образцов](docs/samples/README.md)

## Каркас интерфейса

- [Карусель публикации](apps/frontend/src/features/posts/PostCarousel.tsx) используется при создании поста и при просмотре на `/p/[postId]`.
- [Страницы](apps/frontend/src/app) используют [общую оболочку](apps/frontend/src/features/interface/AppShell.tsx) и [единый список переходов](apps/frontend/src/features/interface/nav-items.ts). После входа ссылка ведёт в собственный [профиль](apps/frontend/src/features/profile) по адресу `/profile/[username]`. Форма редактирования находится в `/settings/profile`. [Проверки и зависимости 002](changes/002-profile/evidence.md).
- [Компоненты shadcn/ui](apps/frontend/src/components/ui) добавляет Abdullo. [Цвета тем](apps/frontend/src/features/preferences/theme.css) подготовлены для 015.
- [Проверка маршрутов](e2e/routes.spec.ts) и [проверка меню](e2e/navigation.spec.ts) запускаются через `npm run e2e`. [Отчёт 014](changes/014-interface/evidence.md) отделяет проверку каркаса от приёмки экранов.

## Локальный запуск

Нужны Git, Node.js 24 с npm и Docker Desktop. Подробная инструкция, настройка `.env` и команды остановки находятся в [руководстве запуска](docs/setup.md).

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

Откройте `http://127.0.0.1:3000` и `http://127.0.0.1:4000/health`.

Для проверки 005 из чистой копии используйте [отдельную локальную базу](docs/setup.md#чистая-копия-для-проверки-005). Квоты и ограничения публичного стенда записаны в [протоколе демонстрации](docs/demo-checklist.md).

## Проверки

```sh
npm run check
```

Команда проверяет форматирование, ESLint, TypeScript, тесты и сборки. Инструкции по браузерным проверкам находятся в [руководстве запуска](docs/setup.md).

## Важно о документах

Текущие владельцы функций — Abdullo, Murod и Daler. Единственные актуальные источники распределения — [план шага 4](docs/step-4.md) и [матрица приёмки](docs/acceptance.md). Статус согласований смотрите в файлах `gate-*.txt` и правилах [AW](docs/workflow.md).
