# Кто какую страницу делает

Найдите своё имя и откройте свою таблицу. Общие файлы и границы описаны в [карте владения](ownership.md), порядок работы — в [плане команды](step-4.md).

Все пути страниц начинаются с `apps/frontend/src/app/`. Страница — тонкий файл. Сам экран лежит в `apps/frontend/src/features/<папка>/`.

## Dev 1 · Abdullo — 10 страниц

| Адрес                           | Файл страницы                           | Компонент              | Функция |
| ------------------------------- | --------------------------------------- | ---------------------- | ------- |
| `/login`                        | `login/page.tsx`                        | `LoginPage`            | 001     |
| `/register`                     | `register/page.tsx`                     | `RegisterPage`         | 001     |
| `/settings/password`            | `settings/password/page.tsx`            | `PasswordSettingsPage` | 001     |
| `/profile/[username]`           | `profile/[username]/page.tsx`           | `ProfilePage`          | 002     |
| `/profile/[username]/followers` | `profile/[username]/followers/page.tsx` | `FollowersPage`        | 002     |
| `/profile/[username]/following` | `profile/[username]/following/page.tsx` | `FollowingPage`        | 002     |
| `/settings/profile`             | `settings/profile/page.tsx`             | `ProfileSettingsPage`  | 002     |
| `/follow-requests`              | `follow-requests/page.tsx`              | `FollowRequestsPage`   | 003     |
| `/search`                       | `search/page.tsx`                       | `SearchPage`           | 004     |
| `/settings`                     | `settings/page.tsx`                     | `SettingsPage`         | 014     |

Ещё файлы Abdullo:

- Папки экранов: `features/account`, `features/profile`, `features/access`, `features/search`, `features/interface`.
- Общее для интерфейса: `components/ui/**`, `components.json`, `next.config.ts`, `vitest.config.mts`, `src/lib/**`, `src/store/**`. Murod и Daler просят добавить туда нужное.
- Общая оболочка: `app/layout.tsx`, `app/globals.css`, `app/not-found.tsx`, `app/error.tsx`, `app/loading.tsx`. Раньше `layout.tsx` и `globals.css` были у Daler, они переходят вместе с 014.
- Сервер: `apps/backend/src/modules/account`, `profile`, `access`, `search`.
- Общее: `apps/backend/prisma/**`, `apps/backend/src/app.ts`, `database-url.ts`, `check-db.ts`, `apps/backend/src/lib/**`, `packages/shared/src/index.ts`, `packages/shared/src/errors.ts`, корневые настройки, `docs/**`.
- У 005 страниц нет. Её результат — запуск, деплой, `docs/demo-checklist.md`, `e2e/delivery.spec.ts`, `e2e/load.spec.ts`.

## Dev 2 · Murod — 12 страниц

| Адрес                 | Файл страницы                 | Компонент          | Функция |
| --------------------- | ----------------------------- | ------------------ | ------- |
| `/`                   | `page.tsx` (уже есть)         | `Home`             | 007     |
| `/create`             | `create/page.tsx`             | `CreatePostPage`   | 006     |
| `/p/[postId]`         | `p/[postId]/page.tsx`         | `PostPage`         | 006     |
| `/archive`            | `archive/page.tsx`            | `PostArchivePage`  | 006     |
| `/explore`            | `explore/page.tsx`            | `ExplorePage`      | 008     |
| `/saved`              | `saved/page.tsx`              | `SavedPage`        | 008     |
| `/create/story`       | `create/story/page.tsx`       | `CreateStoryPage`  | 009     |
| `/create/reel`        | `create/reel/page.tsx`        | `CreateReelPage`   | 009     |
| `/stories/[username]` | `stories/[username]/page.tsx` | `StoryViewerPage`  | 009     |
| `/archive/stories`    | `archive/stories/page.tsx`    | `StoryArchivePage` | 009     |
| `/reels`              | `reels/page.tsx`              | `ReelsPage`        | 009     |
| `/reels/[reelId]`     | `reels/[reelId]/page.tsx`     | `ReelPage`         | 009     |

Ещё файлы Murod:

- Папки экранов: `features/posts`, `features/feed`, `features/explore`, `features/stories-reels`.
- Сервер: `apps/backend/src/modules/posts`, `feed`, `explore`, `stories-reels`, `seed`.
- У 010 страниц нет. Её результат — `npm run db:seed`. Файл `apps/backend/prisma/seed.ts` лежит в папке Abdullo, поэтому подключение согласуй с ним.

## Dev 3 · Daler — 4 страницы

| Адрес                      | Файл страницы                      | Компонент           | Функция |
| -------------------------- | ---------------------------------- | ------------------- | ------- |
| `/direct`                  | `direct/page.tsx`                  | `DirectPage`        | 011     |
| `/direct/[conversationId]` | `direct/[conversationId]/page.tsx` | `ConversationPage`  | 011     |
| `/notifications`           | `notifications/page.tsx`           | `NotificationsPage` | 012     |
| `/settings/preferences`    | `settings/preferences/page.tsx`    | `PreferencesPage`   | 015     |

Ещё файлы Daler:

- Папки экранов: `features/direct`, `features/notifications`, `features/media`, `features/preferences`.
- Сервер: `apps/backend/src/modules/direct`, `notifications`, `media`, а также `apps/backend/src/server.ts` (подключение Socket.IO).
- У 013 страниц нет. Её результат — общие компоненты `MediaPicker` и `MediaView`. Их используют аватар, посты, Stories, Reels и чат.
- Цвета тем: `features/preferences/theme.css`. Abdullo подключает этот файл в `globals.css` одной строкой.

**Всего 26 страниц: 10 + 12 + 4.** Тесты и типы лежат там, где указано в `plan.md` функции: `apps/backend/test/`, `e2e/`, `packages/shared/src/`.
