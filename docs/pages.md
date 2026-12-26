# Кто какую страницу делает

Найдите своё имя и откройте свою таблицу. Общие файлы и границы описаны в [карте владения](ownership.md), порядок работы — в [плане команды](step-4.md).

Все пути страниц начинаются с `apps/frontend/src/app/`. Страница — тонкий файл. Сам экран лежит в `apps/frontend/src/features/<папка>/`.

## Dev 1 · Abdullo — 10 страниц

| Адрес                           | Файл страницы                           | Компонент              | Функция | Дизайн                                         |
| ------------------------------- | --------------------------------------- | ---------------------- | ------- | ---------------------------------------------- |
| `/login`                        | `login/page.tsx`                        | `LoginPage`            | 001     | [снимки 001](../changes/001-account/plan.md)   |
| `/register`                     | `register/page.tsx`                     | `RegisterPage`         | 001     | [снимки 001](../changes/001-account/plan.md)   |
| `/settings/password`            | `settings/password/page.tsx`            | `PasswordSettingsPage` | 001     | [снимки 001](../changes/001-account/plan.md)   |
| `/profile/[username]`           | `profile/[username]/page.tsx`           | `ProfilePage`          | 002     | [снимки 002](../changes/002-profile/plan.md)   |
| `/profile/[username]/followers` | `profile/[username]/followers/page.tsx` | `FollowersPage`        | 002     | [снимки 002](../changes/002-profile/plan.md)   |
| `/profile/[username]/following` | `profile/[username]/following/page.tsx` | `FollowingPage`        | 002     | [снимки 002](../changes/002-profile/plan.md)   |
| `/settings/profile`             | `settings/profile/page.tsx`             | `ProfileSettingsPage`  | 002     | [снимки 002](../changes/002-profile/plan.md)   |
| `/follow-requests`              | `follow-requests/page.tsx`              | `FollowRequestsPage`   | 003     | [снимки 003](../changes/003-access/plan.md)    |
| `/search`                       | `search/page.tsx`                       | `SearchPage`           | 004     | [снимки 004](../changes/004-search/plan.md)    |
| `/settings`                     | `settings/page.tsx`                     | `SettingsPage`         | 014     | [снимки 014](../changes/014-interface/plan.md) |

Ещё файлы Abdullo:

- Папки экранов: `features/account`, `features/profile`, `features/access`, `features/search`, `features/interface`.
- Общее для интерфейса: `components/ui/**`, `components.json`, `next.config.ts`, `vitest.config.mts`, `src/lib/**`, `src/store/**`. Murod и Daler просят добавить туда нужное.
- Общая оболочка: `app/layout.tsx`, `app/globals.css`, `app/not-found.tsx`, `app/error.tsx`, `app/loading.tsx`. Раньше `layout.tsx` и `globals.css` были у Daler, они переходят вместе с 014.
- Сервер: `apps/backend/src/modules/account`, `profile`, `access`, `search`.
- Общее: `apps/backend/prisma/**`, `apps/backend/src/app.ts`, `database-url.ts`, `check-db.ts`, `apps/backend/src/lib/**`, `packages/shared/src/index.ts`, `packages/shared/src/errors.ts`, корневые настройки, `docs/**`.
- У 005 страниц нет. Её результат — запуск, деплой, `docs/demo-checklist.md`, `e2e/delivery.spec.ts`, `e2e/load.spec.ts`.

## Dev 2 · Murod — 12 страниц

| Адрес                 | Файл страницы                 | Компонент          | Функция | Дизайн                                             |
| --------------------- | ----------------------------- | ------------------ | ------- | -------------------------------------------------- |
| `/`                   | `page.tsx` (уже есть)         | `Home`             | 007     | [снимки 007](../changes/007-feed/plan.md)          |
| `/create`             | `create/page.tsx`             | `CreatePostPage`   | 006     | [снимки 006](../changes/006-posts/plan.md)         |
| `/p/[postId]`         | `p/[postId]/page.tsx`         | `PostPage`         | 006     | [снимки 006](../changes/006-posts/plan.md)         |
| `/archive`            | `archive/page.tsx`            | `PostArchivePage`  | 006     | [снимки 006](../changes/006-posts/plan.md)         |
| `/explore`            | `explore/page.tsx`            | `ExplorePage`      | 008     | [снимки 008](../changes/008-explore/plan.md)       |
| `/saved`              | `saved/page.tsx`              | `SavedPage`        | 008     | [снимки 008](../changes/008-explore/plan.md)       |
| `/create/story`       | `create/story/page.tsx`       | `CreateStoryPage`  | 009     | [снимки 009](../changes/009-stories-reels/plan.md) |
| `/create/reel`        | `create/reel/page.tsx`        | `CreateReelPage`   | 009     | [снимки 009](../changes/009-stories-reels/plan.md) |
| `/stories/[username]` | `stories/[username]/page.tsx` | `StoryViewerPage`  | 009     | [снимки 009](../changes/009-stories-reels/plan.md) |
| `/archive/stories`    | `archive/stories/page.tsx`    | `StoryArchivePage` | 009     | [снимки 009](../changes/009-stories-reels/plan.md) |
| `/reels`              | `reels/page.tsx`              | `ReelsPage`        | 009     | [снимки 009](../changes/009-stories-reels/plan.md) |
| `/reels/[reelId]`     | `reels/[reelId]/page.tsx`     | `ReelPage`         | 009     | [снимки 009](../changes/009-stories-reels/plan.md) |

Ещё файлы Murod:

- Папки экранов: `features/posts`, `features/feed`, `features/explore`, `features/stories-reels`.
- Сервер: `apps/backend/src/modules/posts`, `feed`, `explore`, `stories-reels`, `seed`.
- У 010 страниц нет. Её результат — `npm run db:seed`. Файл `apps/backend/prisma/seed.ts` лежит в папке Abdullo, поэтому подключение согласуй с ним.

## Dev 3 · Daler — 4 страницы

| Адрес                      | Файл страницы                      | Компонент           | Функция | Дизайн                                             |
| -------------------------- | ---------------------------------- | ------------------- | ------- | -------------------------------------------------- |
| `/direct`                  | `direct/page.tsx`                  | `DirectPage`        | 011     | [снимки 011](../changes/011-direct/plan.md)        |
| `/direct/[conversationId]` | `direct/[conversationId]/page.tsx` | `ConversationPage`  | 011     | [снимки 011](../changes/011-direct/plan.md)        |
| `/notifications`           | `notifications/page.tsx`           | `NotificationsPage` | 012     | [снимки 012](../changes/012-notifications/plan.md) |
| `/settings/preferences`    | `settings/preferences/page.tsx`    | `PreferencesPage`   | 015     | [снимки 015](../changes/015-preferences/plan.md)   |

Ещё файлы Daler:

- Папки экранов: `features/direct`, `features/notifications`, `features/media`, `features/preferences`.
- Сервер: `apps/backend/src/modules/direct`, `notifications`, `media`, а также `apps/backend/src/server.ts` (подключение Socket.IO).
- У 013 страниц нет. Её результат — общие компоненты `MediaPicker` и `MediaView`. Их используют аватар, посты, Stories, Reels и чат.
- Цвета тем: `features/preferences/theme.css`. Abdullo подключает этот файл в `globals.css` одной строкой.

## Новые страницы

| Адрес                                    | Папка экрана       | Что делает                                   |
| ---------------------------------------- | ------------------ | -------------------------------------------- |
| `/login/phone`                           | `features/account` | Вход по коду из СМС                          |
| `/forgot-password`, `/reset-password`    | `features/account` | Восстановление пароля через письмо           |
| `/settings/delete`                       | `features/account` | Удаление аккаунта                            |
| `/settings/blocked`                      | `features/safety`  | Кого вы заблокировали                        |
| `/settings/close-friends`                | `features/safety`  | Близкие друзья для историй                   |
| `/settings/notifications`                | `features/push`    | Уведомления на устройство                    |
| `/tags/[tag]`                            | `features/tags`    | Публикации и Reels по хештегу                |
| `/live`, `/live/[username]`              | `features/live`    | Начать эфир и смотреть эфир                  |
| `/admin`, `/admin/users`, `/admin/stats` | `features/admin`   | Жалобы, люди, статистика. Только для `ADMIN` |

Комментарии (`features/feed`), отправка в чат (`features/share`) и группы (`features/direct`) отдельных страниц не имеют.

**В первой версии было 26 страниц: 10 + 12 + 4.** Тесты и типы лежат там, где указано в `plan.md` функции: `apps/backend/test/`, `e2e/`, `packages/shared/src/`.
