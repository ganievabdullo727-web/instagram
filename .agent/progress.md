# Прогресс большой доработки

Обновлять после каждого шага. После сжатия контекста читать этот файл первым.

## Цель

Добавить недостающие функции Instagram, сделать код простым (стиль из zip «shef-fronten dev2 Murod»),
файлы кода 20–180 строк, комментарии короткие, на простом таджикском (душанбинский разговорный).
Всё отправить в `main`, развернуть на Vercel, проверить ПК 1440 и телефон 390.

## Решения шефа (26.12.2026)

- Supabase Free создаёт ассистент через Vercel. Ключи Google и провайдера СМС шеф вносит сам в панели Supabase.
- Согласования AW убираем из хука и CI. Остаются lint, TypeScript, тесты, сборка, e2e.
- Всё идёт в `main`, лишних веток на GitHub нет. Без `--force` и `--no-verify`.
- Новые библиотеки и непонятный код без нужды не добавлять. Методы только из CODE-STYLE.md.

## Шаги

- [x] 1. Прочитать zip, схему базы, размеры файлов
- [ ] 2. Правила: хук, CI, AGENTS.md, docs
- [ ] 3. База: миграция для новых функций
- [ ] 4. Reels: комментарии; Story: ответ и реакция; отправка Reel и Story в чат
- [ ] 5. Чат: ответ на сообщение, пересылка, удаление у себя и у всех, удаление чата
- [ ] 6. Хештеги и @упоминания
- [ ] 7. Блок, жалоба, близкие друзья
- [ ] 8. Группы, push, эфир
- [ ] 9. Аккаунт: удаление, Supabase (Google, СМС, восстановление пароля)
- [ ] 10. Админка
- [ ] 11. Своя функция, которой нет в Instagram
- [ ] 12. Дизайн и разбор файлов больше 180 строк (список ниже)
- [ ] 13. Проверка: check, e2e, ПК и телефон, push, Vercel
- [ ] 14. Отчёт: чей код был нечистым, что добавлено, изменено, удалено, починено

## Файлы больше 180 строк (без тестов и components/ui)

Dev 2: feed.service 354, stories-reels.service 378, explore.service 217, posts.service 217, seed.service 212,
PostCard 289, DialogSharePost 257, StoryViewer 256, PostMenu 233, CreatePostPage 214, CommentList 198, PostCarousel 196.
Dev 3: direct.service 417, media.service 279, DialogCamera 524, Chat 313, MessageForm 304, useCallZustand 251,
DialogMyNote 239, camera-effects 222, MessageRow 219, ConversationsList 217, DialogCall 184, NotificationsList 183.
Dev 1: profile.service 238, access.service 222, ProfileHighlights 405, EditProfileForm 305, SearchHistory 203, SearchBox 189.
Словарь dictionary-en 533 — данные, разделить по темам.
Авторов перед отчётом проверить через `git log`, папка не доказывает автора.

## Как запускать локально

- База: `POSTGRES_PORT=55432 docker compose up -d --wait db` (5432 занят чужим процессом).
- e2e: `POSTGRES_PORT=55432 PW_CHANNEL=chrome API_URL=http://127.0.0.1:4100`, сборка с тем же `API_URL`.

## Открытые вопросы

- Видеозвонок после STUN: первая проверка не прошла, две следующие прошли. Причина не найдена.
- В рабочей базе остались тестовые аккаунты `smoke…`. Удалять только после ответа шефа.
