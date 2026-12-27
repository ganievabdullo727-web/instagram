# Прогресс большой доработки

Обновлять после каждого шага. После сжатия контекста читать этот файл первым.

## Цель

Добавить недостающие функции Instagram, сделать код простым (стиль из zip «shef-fronten dev2 Murod»),
файлы кода 20–180 строк, комментарии короткие, на простом таджикском (душанбинский разговорный).
Всё отправить в `main`, развернуть на Vercel, проверить ПК 1440 и телефон 390.

## Решения шефа (26.12.2026)

- Supabase, вход через Google и СМС и восстановление пароля убраны по решению шефа (27.12.2026).
- Согласования AW убираем из хука и CI. Остаются lint, TypeScript, тесты, сборка, e2e.
- Всё идёт в `main`, лишних веток на GitHub нет. Без `--force` и `--no-verify`.
- Новые библиотеки и непонятный код без нужды не добавлять. Методы только из CODE-STYLE.md.

## Шаги

- [x] 1. Прочитать zip, схему базы, размеры файлов
- [x] 2. Правила: хук, CI, AGENTS.md, docs (commit 0fe1f9e)
- [x] 3. База: миграции `new_features`, `accounts_and_realtime`
- [x] 4. Reels: комментарии; Story: ответ и реакция; отправка Reel и Story в чат
- [x] 5. Чат: ответ на сообщение, пересылка, удаление у себя и у всех, удаление чата
- [x] 6. Хештеги (`/tags/…`, поиск `#`) и @упоминания
- [x] 7. Блок, жалоба, близкие друзья (меню профиля, `/settings/blocked`, `/settings/close-friends`)
- [x] 8. Группы, push (`public/sw.js`, `/settings/notifications`), эфир (`/live`)
- [x] 9. Аккаунт: удаление с паролем
- [x] 10. Админка `/admin` (жалобы, люди, статистика)
- [x] 11. Своя функция: капсула времени в чате
- [x] 12. Файлы больше 180 строк разделены, весь интерфейс переведён через `t()`, словарь по темам
- [x] 13. check, e2e, ПК и телефон, push, Vercel. На сайте проверены чат, звонок, эфир, Reels
- [x] 14. Отчёт: чей код был нечистым, что добавлено, изменено, удалено, починено
- [x] 16. Админ скрыт среди людей, `make-admin -- username email` создаёт его без регистрации, видео на фоне входа
- [x] 15. Чистка по zip (27.12.2026): комментарии на таджикском, `el` в списках, данные через `type`,
      убран `notReady`, переведены «Ссылка скопирована» и подписи лайка Reel/Story и закладки
- [x] 17. Reels на всю высоту, видео в ленте, посты 4:5, лента по центру, 12 демо-профилей (`db:demo`),
      скрытый служебный админ через `User.isHidden`, лимит регистрации, заголовки безопасности,
      три файла для защиты в `docs/defense`

## Состояние

- Код серверной и клиентской части написан. Юнит-тесты: сервер 281, клиент 114, зелёные.
- VAPID уже в Vercel. Админ на сайте: профиль шефа, назначается через `make-admin`.
- Env для Vercel: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, DATABASE_URL_UNPOOLED.
- Админ: `npm run make-admin -w @instagram/backend -- username`.

## Чей код был нечистым (для отчёта)

Строки до разделения. Dev 2: feed.service 354, stories-reels.service 378, explore.service 217, posts.service 217,
seed.service 212, PostCard 289, DialogSharePost 257, StoryViewer 256, PostMenu 233, CreatePostPage 214, CommentList 198, PostCarousel 196.
Dev 3: direct.service 417, media.service 279, DialogCamera 524, Chat 313, MessageForm 304, useCallZustand 251,
DialogMyNote 239, camera-effects 222, MessageRow 219, ConversationsList 217, DialogCall 184, NotificationsList 183, dictionary-en 533.
Dev 1: profile.service 238, access.service 222, ProfileHighlights 405, EditProfileForm 305, SearchHistory 203, SearchBox 189.
У Dev 1 и Dev 2 многие тексты были без перевода: английский язык показывал русский.
Авторов перед отчётом проверить через `git log`, папка не доказывает автора.

## Как запускать локально

- База: `POSTGRES_PORT=55432 docker compose up -d --wait db` (5432 занят чужим процессом).
- e2e: `POSTGRES_PORT=55432 PW_CHANNEL=chrome API_URL=http://127.0.0.1:4100`. Сначала собрать frontend с тем же `API_URL` и backend.

## Открытые вопросы

- Realtime на Vercel исправлен (0ec69b7): спящие серверы не отвечали. Между разными сетями без TURN звонок не проверен.
- В рабочей базе остались тестовые аккаунты `smoke…`. Удалять только после ответа шефа.
