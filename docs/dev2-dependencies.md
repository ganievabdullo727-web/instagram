# Dev 2 · Зависимости Мурода

Готовые компоненты доступны в ветке `dev1`. Чтобы перенести их в свою ветку, после сохранения локальных правок выполните `git pull --no-rebase origin dev1`. Команда объединит изменения с текущей веткой.

Страницы и API по каждому модулю перечислены в [карте страниц](pages.md) и [карте сервера](backend.md#006--публикации-и-архив).

| Модуль                           | Страницы                                                                                                | Что нужно от общих модулей                                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 006 · Публикации и архив         | `/create`, `/p/[postId]`, `/archive`                                                                    | `MediaPicker` при создании, `MediaView` при просмотре, `checkMedia` перед привязкой файлов, `visibleAuthor` и `canSeeContent` для проверки доступа. |
| 007 · Лента, лайки и комментарии | `/`                                                                                                     | Общий `Card`, `MediaView`, фильтр `visibleAuthor`, события 012 для лайков и комментариев.                                                           |
| 008 · Explore и сохранённое      | `/explore`, `/saved`                                                                                    | `MediaView` для сеток, `visibleAuthor` для отбора доступного, серверные курсоры для догрузки.                                                       |
| 009 · Stories и Reels            | `/create/story`, `/create/reel`, `/stories/[username]`, `/archive/stories`, `/reels`, `/reels/[reelId]` | `MediaPicker` и `MediaView`, проверка файлов `checkMedia`, права 003 и события 012.                                                                 |
| 010 · Демоданные                 | Команда наполнения базы                                                                                 | Общая схема Prisma, согласованные связи пользователей, публикаций и медиа.                                                                          |

## Подключение

- **Card** добавлен из реестра shadcn/ui по конфигурации проекта. Импортируйте `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent` и `CardFooter` из `@/components/ui/card` по потребности. [Код](../apps/frontend/src/components/ui/card.tsx)
- **Права** уже реализованы в 003. Для Prisma-подборки используйте `author: visibleAuthor(viewerId)`, для проверки одного автора — `canSeeContent(viewerId, ownerId)`. Каждый модуль отдельно фильтрует архив и срок истории. [Код](../apps/backend/src/modules/access/access.service.ts)
- **Медиа**. Добавлены [MediaPicker](../apps/frontend/src/features/media/MediaPicker.tsx) и [MediaView](../apps/frontend/src/features/media/MediaView.tsx). Компоненты используют существующие `uploadMedia` и `getMediaUrl`. Серверные `saveMedia`, `getMediaFile` и `checkMedia` в текущей ветке возвращают `NOT_READY`. Реальные загрузка, привязка и воспроизведение ждут сервер 013. [Клиент](../apps/frontend/src/features/media/media.api.ts) · [Сервер](../apps/backend/src/modules/media/media.service.ts)
- **Уведомления**. Для записи внутри транзакции используйте `createNotification`, для сигнала после неё — `sendEvent`. В этой версии реализация доставки ещё зависит от 012. [Код](../apps/backend/src/modules/notifications/notifications.events.ts)

## Пример для публикации

`MediaPicker` начинает загрузку после выбора. В начале он передаёт пустой массив, чтобы предыдущий набор не попал в новую публикацию. Полный набор `UploadedMedia[]` приходит после успешной загрузки каждого файла в исходном порядке. Обработчик публикации остаётся у Dev2. Блокируйте отправку, пока массив пуст или форма сохраняется.

```tsx
<MediaPicker purpose="POST" onChange={setMedia} disabled={saving} />
<MediaView mediaId={item.mediaId} kind={item.kind} alt="Материал публикации" />
```

Тип и размер файла на клиенте проверяются для быстрого ответа. Проверку содержимого, длительности, владельца и доступа выполняет 013 на сервере. Клиентский прогресс показывает число завершённых загрузок.
