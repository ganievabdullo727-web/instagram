# Сервер · кто какой файл меняет

Найдите своё имя, откройте свой раздел: там указаны основные файлы для вашей логики. Другие файлы тоже можно менять, если это нужно для исправления или функции. Подготовлены маршруты, схема базы, типы и запросы фронтенда. Защищённые запросы проходят через `requireUser`. Поиск сеанса `findUserId` пока ожидает реализации в 001. Пока логики нет, сервер отвечает `501` и кодом `NOT_READY`.

| Кто                                | Функции                 | Папки в `apps/backend/src/modules/`                 |
| ---------------------------------- | ----------------------- | --------------------------------------------------- |
| [Dev 1 · Abdullo](#dev-1--abdullo) | 001, 002, 003, 004      | `account`, `profile`, `access`, `search`            |
| [Dev 2 · Murod](#dev-2--murod)     | 006, 007, 008, 009, 010 | `posts`, `feed`, `explore`, `stories-reels`, `seed` |
| [Dev 3 · Daler](#dev-3--daler)     | 011, 012, 013           | `direct`, `notifications`, `media`                  |

У 005, 014 и 015 своей серверной логики нет.

## Как сделать одну функцию

1. Пройдите третьи ворота своей функции и создайте ветку `feature/NNN-name` по [процессу](workflow.md).
2. Откройте `apps/backend/test/<функция>.test.ts`. Возьмите одну строку `it.todo`, замените её на `it` и убедитесь, что тест падает.
3. Откройте `<функция>.service.ts`. Над каждой функцией написано, что она делает. Удалите `notReady` и напишите логику. Образец — раздел 5 в [правилах кода](code-rules.md).
4. Повторите тест. Он прошёл — берите следующую строку.
5. На странице вызовите готовую функцию: чтение из `<функция>.server.ts`, кнопки и формы из `<функция>.api.ts`. Адрес сервера в компоненте не пишите.
6. Запустите `npm run check`.

```text
страница → feed.server.ts ─┐
                           ├→ /api/feed → feed.router.ts → feed.service.ts → база
кнопка   → feed.api.ts  ───┘                                ↑ логику пишете здесь
```

## Чтобы не перемешать

- Меняйте только папки своего раздела. Чужой файл не трогайте, напишите владельцу.
- `schema.prisma`, `app.ts`, `src/lib/**`, `errors.ts` и `packages/shared/src/index.ts` меняет только Abdullo.
- `server.ts` меняет только Daler.
- Нужен новый адрес — добавьте его в свой router и попросите Abdullo дописать строку в `apps/backend/test/routes.test.ts`.
- Нужно новое поле в ответе — меняйте свой файл в `packages/shared/src/` и предупредите тех, кто его читает.

## Общие функции: берите готовое имя

Их пишет владелец, вызывают остальные. Свою копию не делайте.

| Функция                                 | Откуда                    | Кто пишет                    | Кому нужна                  |
| --------------------------------------- | ------------------------- | ---------------------------- | --------------------------- |
| `getUserId(response)`                   | `lib/require-user.ts`     | готова                       | всем router                 |
| `olderThan(cursor)`, `makeCursor(item)` | `lib/cursor.ts`           | готовы                       | всем спискам по 20 записей  |
| `prisma`                                | `lib/prisma.ts`           | готов                        | всем service                |
| `findUserId(token)`                     | `account.service.ts`      | Abdullo                      | `requireUser`, Socket.IO    |
| `visibleAuthor`, `canSeeContent`        | `access.service.ts`       | Abdullo                      | 002, 004, 006–009, 012, 013 |
| `canSendMessage`                        | `access.service.ts`       | Abdullo                      | 011                         |
| `changePrivacy`                         | `access.service.ts`       | Abdullo                      | 002                         |
| `checkMedia`                            | `media.service.ts`        | Daler                        | 002, 006, 009, 011          |
| `createNotification`, `sendEvent`       | `notifications.events.ts` | Daler, пока ничего не делают | 003, 007, 009, 011          |

Функция возвращает готовые данные, строку с кодом ошибки или ничего. Строку router сам превращает в ответ с нужным статусом.

`olderThan` и условие с `OR` в одном `where` соединяйте через `AND: [условие, olderThan(cursor)]`, иначе одно `OR` затрёт другое. У лайков, закладок и просмотров нет поля `id`: там соберите условие сами из `readCursor`.

## Что делать первым

1. Abdullo: `findUserId`, `register`, `login`. До этого закрытые адреса никого не пропускают.
2. Abdullo: `visibleAuthor`, `canSeeContent`. Daler: `saveMedia`, `checkMedia` для фото.
3. Murod: `createPost`, `getFeed`. Daler: `createNotification`.
4. Дальше по порядку из [плана команды](step-4.md).

Пока вход не готов, проверяйте свою логику тестом service напрямую: вызовите функцию с ID созданного в тесте пользователя.

## База

Все таблицы уже описаны в `apps/backend/prisma/schema.prisma` и разделены по владельцам.

```sh
docker compose up -d --wait db
npm run db:migrate
npm run db:generate
```

`npm run db:seed` заработает после 010.

## Dev 1 · Abdullo

### 001 · Аккаунт и сеанс

| Что                     | Файл                                                                           |
| ----------------------- | ------------------------------------------------------------------------------ |
| **Пишете логику**       | `apps/backend/src/modules/account/account.service.ts`                          |
| Адреса, готовы          | `apps/backend/src/modules/account/account.router.ts`                           |
| Тесты, раскрываете      | `apps/backend/test/account.test.ts`                                            |
| Типы ответа             | `packages/shared/src/account.ts`                                               |
| Связь с экраном, готова | `account.server.ts` и `account.api.ts` в `apps/frontend/src/features/account/` |

| Функция          | Адрес                      | Критерии                  |
| ---------------- | -------------------------- | ------------------------- |
| `register`       | `POST /api/auth/register`  | AC1, AC2, AC3, AC11, AC12 |
| `login`          | `POST /api/auth/login`     | AC4, AC5, AC12, AC13      |
| `getCurrentUser` | `GET /api/auth/me`         | AC4                       |
| `logout`         | `POST /api/auth/logout`    | AC10                      |
| `changePassword` | `PATCH /api/auth/password` | AC8, AC9                  |
| `findUserId`     | вызывают другие модули     | AC7, AC10                 |

### 002 · Профиль

| Что                     | Файл                                                                           |
| ----------------------- | ------------------------------------------------------------------------------ |
| **Пишете логику**       | `apps/backend/src/modules/profile/profile.service.ts`                          |
| Адреса, готовы          | `apps/backend/src/modules/profile/profile.router.ts`                           |
| Тесты, раскрываете      | `apps/backend/test/profile.test.ts`                                            |
| Типы ответа             | `packages/shared/src/profile.ts`                                               |
| Связь с экраном, готова | `profile.server.ts` и `profile.api.ts` в `apps/frontend/src/features/profile/` |

| Функция              | Адрес                                   | Критерии           |
| -------------------- | --------------------------------------- | ------------------ |
| `getProfileSettings` | `GET /api/me/profile`                   | AC1                |
| `updateProfile`      | `PATCH /api/me/profile`                 | AC1, AC2, AC3      |
| `getProfile`         | `GET /api/profiles/:username`           | AC4, AC5, AC6, AC7 |
| `getFollowers`       | `GET /api/profiles/:username/followers` | AC5, AC6           |
| `getFollowing`       | `GET /api/profiles/:username/following` | AC5, AC6           |
| `getProfilePosts`    | `GET /api/profiles/:username/posts`     | AC7, AC8           |
| `getProfileReels`    | `GET /api/profiles/:username/reels`     | AC7, AC8           |

### 003 · Подписки и доступ

| Что                     | Файл                                                                        |
| ----------------------- | --------------------------------------------------------------------------- |
| **Пишете логику**       | `apps/backend/src/modules/access/access.service.ts`                         |
| Адреса, готовы          | `apps/backend/src/modules/access/access.router.ts`                          |
| Тесты, раскрываете      | `apps/backend/test/access.test.ts`                                          |
| Типы ответа             | `packages/shared/src/access.ts`                                             |
| Связь с экраном, готова | `access.server.ts` и `access.api.ts` в `apps/frontend/src/features/access/` |

| Функция               | Адрес                                    | Критерии                      |
| --------------------- | ---------------------------------------- | ----------------------------- |
| `visibleAuthor`       | вызывают другие модули                   | AC8, AC9                      |
| `canSeeContent`       | вызывают другие модули                   | AC8, AC9                      |
| `canSendMessage`      | вызывают другие модули                   | AC6, AC7, AC11                |
| `changePrivacy`       | вызывают другие модули                   | AC10, AC11                    |
| `followUser`          | `PUT /api/follows/:userId`               | AC1, AC2, AC5, AC6, AC7, AC13 |
| `unfollowUser`        | `DELETE /api/follows/:userId`            | AC1, AC2, AC5, AC6, AC7, AC13 |
| `getFollowRequests`   | `GET /api/follow-requests`               | AC3, AC4                      |
| `acceptFollowRequest` | `PUT /api/follow-requests/:requestId`    | AC3, AC4, AC5, AC12           |
| `rejectFollowRequest` | `DELETE /api/follow-requests/:requestId` | AC3, AC4, AC5, AC12           |
| `removeFollower`      | `DELETE /api/me/followers/:userId`       | AC14                          |

### 004 · Поиск

| Что                     | Файл                                                                        |
| ----------------------- | --------------------------------------------------------------------------- |
| **Пишете логику**       | `apps/backend/src/modules/search/search.service.ts`                         |
| Адреса, готовы          | `apps/backend/src/modules/search/search.router.ts`                          |
| Тесты, раскрываете      | `apps/backend/test/search.test.ts`                                          |
| Типы ответа             | `packages/shared/src/search.ts`                                             |
| Связь с экраном, готова | `search.server.ts` и `search.api.ts` в `apps/frontend/src/features/search/` |

| Функция              | Адрес                                     | Критерии      |
| -------------------- | ----------------------------------------- | ------------- |
| `searchUsers`        | `GET /api/search/users`                   | AC1, AC2, AC4 |
| `getSearchHistory`   | `GET /api/me/search-history`              | AC4, AC7      |
| `clearSearchHistory` | `DELETE /api/me/search-history`           | AC6, AC7      |
| `deleteSearch`       | `DELETE /api/me/search-history/:searchId` | AC5, AC7      |

## Dev 2 · Murod

### 006 · Публикации и архив

| Что                     | Файл                                                                     |
| ----------------------- | ------------------------------------------------------------------------ |
| **Пишете логику**       | `apps/backend/src/modules/posts/posts.service.ts`                        |
| Адреса, готовы          | `apps/backend/src/modules/posts/posts.router.ts`                         |
| Тесты, раскрываете      | `apps/backend/test/posts.test.ts`                                        |
| Типы ответа             | `packages/shared/src/posts.ts`                                           |
| Связь с экраном, готова | `posts.server.ts` и `posts.api.ts` в `apps/frontend/src/features/posts/` |

| Функция          | Адрес                               | Критерии           |
| ---------------- | ----------------------------------- | ------------------ |
| `createPost`     | `POST /api/posts`                   | AC1, AC2, AC3, AC4 |
| `getPost`        | `GET /api/posts/:postId`            | AC6, AC9, AC11     |
| `updatePost`     | `PATCH /api/posts/:postId`          | AC5, AC6, AC7, AC8 |
| `deletePost`     | `DELETE /api/posts/:postId`         | AC8, AC11          |
| `archivePost`    | `PUT /api/posts/:postId/archive`    | AC8, AC9, AC10     |
| `restorePost`    | `DELETE /api/posts/:postId/archive` | AC8, AC9, AC10     |
| `getPostArchive` | `GET /api/me/archive`               | AC9                |

### 007 · Лента, лайки, комментарии

| Что                     | Файл                                                                  |
| ----------------------- | --------------------------------------------------------------------- |
| **Пишете логику**       | `apps/backend/src/modules/feed/feed.service.ts`                       |
| Адреса, готовы          | `apps/backend/src/modules/feed/feed.router.ts`                        |
| Тесты, раскрываете      | `apps/backend/test/feed.test.ts`                                      |
| Типы ответа             | `packages/shared/src/feed.ts`                                         |
| Связь с экраном, готова | `feed.server.ts` и `feed.api.ts` в `apps/frontend/src/features/feed/` |

| Функция             | Адрес                                  | Критерии            |
| ------------------- | -------------------------------------- | ------------------- |
| `getFeed`           | `GET /api/feed`                        | AC1, AC2, AC3, AC13 |
| `setPostLike`       | `PUT /api/posts/:postId/like`          | AC4, AC5, AC11      |
| `removePostLike`    | `DELETE /api/posts/:postId/like`       | AC4, AC5, AC11      |
| `getPostLikes`      | `GET /api/posts/:postId/likes`         | AC15                |
| `getComments`       | `GET /api/posts/:postId/comments`      | AC6, AC9, AC10      |
| `getReplies`        | `GET /api/comments/:commentId/replies` | AC6, AC9, AC10      |
| `createComment`     | `POST /api/posts/:postId/comments`     | AC6, AC9, AC12      |
| `deleteComment`     | `DELETE /api/comments/:commentId`      | AC7, AC8            |
| `setCommentLike`    | `PUT /api/comments/:commentId/like`    | AC4, AC5, AC11      |
| `removeCommentLike` | `DELETE /api/comments/:commentId/like` | AC4, AC5, AC11      |

### 008 · Explore и сохранённое

| Что                     | Файл                                                                           |
| ----------------------- | ------------------------------------------------------------------------------ |
| **Пишете логику**       | `apps/backend/src/modules/explore/explore.service.ts`                          |
| Адреса, готовы          | `apps/backend/src/modules/explore/explore.router.ts`                           |
| Тесты, раскрываете      | `apps/backend/test/explore.test.ts`                                            |
| Типы ответа             | своих нет, взяты `GridItem` и `GridPage` из `profile.ts`                       |
| Связь с экраном, готова | `explore.server.ts` и `explore.api.ts` в `apps/frontend/src/features/explore/` |

| Функция      | Адрес                                | Критерии                |
| ------------ | ------------------------------------ | ----------------------- |
| `getExplore` | `GET /api/explore`                   | AC1, AC2, AC3, AC4, AC5 |
| `getSaved`   | `GET /api/me/saved`                  | AC8, AC9, AC10          |
| `savePost`   | `PUT /api/me/saved/posts/:postId`    | AC6, AC7, AC10          |
| `unsavePost` | `DELETE /api/me/saved/posts/:postId` | AC6, AC7, AC10          |
| `saveReel`   | `PUT /api/me/saved/reels/:reelId`    | AC6, AC7, AC10          |
| `unsaveReel` | `DELETE /api/me/saved/reels/:reelId` | AC6, AC7, AC10          |

### 009 · Stories и Reels

| Что                     | Файл                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| **Пишете логику**       | `apps/backend/src/modules/stories-reels/stories-reels.service.ts`                                |
| Адреса, готовы          | `apps/backend/src/modules/stories-reels/stories-reels.router.ts`                                 |
| Тесты, раскрываете      | `apps/backend/test/stories-reels.test.ts`                                                        |
| Типы ответа             | `packages/shared/src/stories-reels.ts`                                                           |
| Связь с экраном, готова | `stories-reels.server.ts` и `stories-reels.api.ts` в `apps/frontend/src/features/stories-reels/` |

| Функция           | Адрес                               | Критерии                 |
| ----------------- | ----------------------------------- | ------------------------ |
| `getStoryAuthors` | `GET /api/stories`                  | AC1, AC2, AC12           |
| `getUserStories`  | `GET /api/stories/users/:username`  | AC1, AC2, AC6, AC7, AC12 |
| `createStory`     | `POST /api/stories`                 | AC1, AC9                 |
| `deleteStory`     | `DELETE /api/stories/:storyId`      | AC4, AC5                 |
| `setStoryLike`    | `PUT /api/stories/:storyId/like`    | AC3, AC11                |
| `removeStoryLike` | `DELETE /api/stories/:storyId/like` | AC3, AC11                |
| `viewStory`       | `PUT /api/stories/:storyId/view`    | AC12                     |
| `getStoryViewers` | `GET /api/stories/:storyId/viewers` | AC14                     |
| `getStoryArchive` | `GET /api/me/archive/stories`       | AC6, AC7, AC8            |
| `getReels`        | `GET /api/reels`                    | AC1, AC2                 |
| `createReel`      | `POST /api/reels`                   | AC1, AC10                |
| `getReel`         | `GET /api/reels/:reelId`            | AC2, AC5                 |
| `deleteReel`      | `DELETE /api/reels/:reelId`         | AC4, AC5                 |
| `setReelLike`     | `PUT /api/reels/:reelId/like`       | AC3                      |
| `removeReelLike`  | `DELETE /api/reels/:reelId/like`    | AC3                      |

### 010 · Демонстрационные данные

| Что                | Файл                                                     |
| ------------------ | -------------------------------------------------------- |
| **Пишете логику**  | `apps/backend/src/modules/seed/seed.service.ts`          |
| Запуск, готов      | `apps/backend/prisma/seed.ts`, команда `npm run db:seed` |
| Тесты, раскрываете | `apps/backend/test/seed.test.ts`                         |

## Dev 3 · Daler

### 011 · Direct

| Что                     | Файл                                                                        |
| ----------------------- | --------------------------------------------------------------------------- |
| **Пишете логику**       | `apps/backend/src/modules/direct/direct.service.ts`                         |
| Адреса, готовы          | `apps/backend/src/modules/direct/direct.router.ts`                          |
| Тесты, раскрываете      | `apps/backend/test/direct.test.ts`                                          |
| Типы ответа             | `packages/shared/src/direct.ts`                                             |
| Связь с экраном, готова | `direct.server.ts` и `direct.api.ts` в `apps/frontend/src/features/direct/` |

| Функция            | Адрес                                       | Критерии             |
| ------------------ | ------------------------------------------- | -------------------- |
| `getConversations` | `GET /api/direct`                           | AC1, AC3, AC12, AC17 |
| `openConversation` | `POST /api/direct`                          | AC2, AC4, AC5, AC6   |
| `getConversation`  | `GET /api/direct/:conversationId`           | AC1, AC3, AC7        |
| `getMessages`      | `GET /api/direct/:conversationId/messages`  | AC1, AC3             |
| `sendMessage`      | `POST /api/direct/:conversationId/messages` | AC7, AC8, AC9, AC10  |
| `readMessages`     | `PUT /api/direct/:conversationId/read`      | AC13, AC14, AC17     |
| `deleteMessage`    | `DELETE /api/messages/:messageId`           | AC15                 |
| `setReaction`      | `PUT /api/messages/:messageId/reaction`     | AC11                 |
| `removeReaction`   | `DELETE /api/messages/:messageId/reaction`  | AC11                 |

### 012 · Уведомления

| Что                     | Файл                                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| **Пишете логику**       | `apps/backend/src/modules/notifications/notifications.service.ts` и `notifications.events.ts` рядом |
| Адреса, готовы          | `apps/backend/src/modules/notifications/notifications.router.ts`                                    |
| Тесты, раскрываете      | `apps/backend/test/notifications.test.ts`                                                           |
| Типы ответа             | `packages/shared/src/notifications.ts`                                                              |
| Связь с экраном, готова | `notifications.server.ts` и `notifications.api.ts` в `apps/frontend/src/features/notifications/`    |

| Функция              | Адрес                                           | Критерии           |
| -------------------- | ----------------------------------------------- | ------------------ |
| `createNotification` | вызывают другие модули                          | AC1, AC2, AC3, AC4 |
| `sendEvent`          | вызывают другие модули                          | AC7, AC8           |
| `getNotifications`   | `GET /api/notifications`                        | AC5, AC6, AC8      |
| `readNotification`   | `PATCH /api/notifications/:notificationId/read` | AC5, AC9           |

### 013 · Медиа

| Что                     | Файл                                                 |
| ----------------------- | ---------------------------------------------------- |
| **Пишете логику**       | `apps/backend/src/modules/media/media.service.ts`    |
| Адреса, готовы          | `apps/backend/src/modules/media/media.router.ts`     |
| Тесты, раскрываете      | `apps/backend/test/media.test.ts`                    |
| Типы ответа             | `packages/shared/src/media.ts`                       |
| Связь с экраном, готова | `media.api.ts` в `apps/frontend/src/features/media/` |

| Функция        | Адрес                      | Критерии                |
| -------------- | -------------------------- | ----------------------- |
| `saveMedia`    | `POST /api/media?purpose=` | AC1, AC2, AC3, AC4, AC6 |
| `getMediaFile` | `GET /api/media/:mediaId`  | AC8, AC9                |
| `checkMedia`   | вызывают другие модули     | AC5, AC7, AC10          |

## Что ещё решить

- 001: выбрать библиотеку для хеша пароля, `argon2` или `bcrypt`. Решает Abdullo.
- 012: поставить Socket.IO и первой задачей проверить его через прокси Next.js.
- 013: выбрать способ измерить длительность видео и голоса. Проверить загрузку 50 МБ через прокси Next.js.
