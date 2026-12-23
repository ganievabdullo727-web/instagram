# Снимки-образцы Instagram

По R-044 каждому экрану нужны два настоящих снимка: Instagram Web и Instagram для iPhone. Здесь перечислены все 54 состояния, это 108 файлов. Из этого списка пока нет ни одного. Страницы без входа уже сняты отдельно.

## Как сделать снимок

1. Снимает человек с тестового аккаунта. На снимке не должно быть чужих лиц, имён и переписок.
2. Файл положите в `docs/samples/<номер функции>/` под именем из таблицы.
3. Владелец функции заменяет «нет» в своём `spec.md` на ссылку, дату, размер окна, язык и тему.
4. После правки `spec.md` снова нужны вторые и третьи ворота этой функции. Поэтому снимки лучше добавить до `approve 2`.

Образец нельзя рисовать, генерировать или заменять снимком нашего приложения. Если такого экрана в Instagram нет, спросите тимлида и запишите решение в `spec.md`.

У функций 005 и 010 своих экранов нет.

## Уже снято без входа

Настоящие страницы instagram.com, 23 декабря 2026 года, русский язык. Снимки не изменены.

| Экран       | Компьютер, 1440 × 900                                                         | iPhone, 390 × 844                                                                           | Android, 412 × 915                                                                            |
| ----------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Вход        | [светлая](001/login-web-light.png) · [тёмная](001/login-web-dark.png)         | [светлая](001/login-iphone-web-light.png) · [тёмная](001/login-iphone-web-dark.png)         | [светлая](001/login-android-web-light.png) · [тёмная](001/login-android-web-dark.png)         |
| Регистрация | [светлая](001/register-web-light.png) · [тёмная](001/register-web-dark.png)   | [светлая](001/register-iphone-web-light.png) · [тёмная](001/register-iphone-web-dark.png)   | [светлая](001/register-android-web-light.png) · [тёмная](001/register-android-web-dark.png)   |
| Экран 404   | [светлая](014/not-found-web-light.png) · [тёмная](014/not-found-web-dark.png) | [светлая](014/not-found-iphone-web-light.png) · [тёмная](014/not-found-iphone-web-dark.png) | [светлая](014/not-found-android-web-light.png) · [тёмная](014/not-found-android-web-dark.png) |

- Телефонные снимки — это сайт Instagram в режиме iPhone и Android в Chrome, а не приложение. Для R-044 всё ещё нужны снимки приложения с настоящего iPhone.
- На входе и регистрации нет состояния ошибки, поэтому строки `login-error` и `register-error` остаются открытыми.

## 001 · Аккаунт и сеанс · Abdullo

| Экран                | Состояние                 | Файл Web                     | Файл iPhone                     |
| -------------------- | ------------------------- | ---------------------------- | ------------------------------- |
| `/register`          | Регистрация и ошибка поля | `001/register-error-web.png` | `001/register-error-iphone.png` |
| `/login`             | Вход и неверный пароль    | `001/login-error-web.png`    | `001/login-error-iphone.png`    |
| `/settings/password` | Смена пароля              | `001/password-web.png`       | `001/password-iphone.png`       |
| меню «Ещё»           | Меню выхода               | `001/logout-menu-web.png`    | `001/logout-menu-iphone.png`    |

## 002 · Профиль · Abdullo

| Экран                                          | Состояние                     | Файл Web                      | Файл iPhone                      |
| ---------------------------------------------- | ----------------------------- | ----------------------------- | -------------------------------- |
| `/profile/[username]`                          | Собственный профиль           | `002/own-profile-web.png`     | `002/own-profile-iphone.png`     |
| `/settings/profile`                            | Редактирование и сохранение   | `002/edit-profile-web.png`    | `002/edit-profile-iphone.png`    |
| `/profile/[username]`                          | Чужой открытый профиль        | `002/public-profile-web.png`  | `002/public-profile-iphone.png`  |
| `/profile/[username]`                          | Закрытый профиль до одобрения | `002/private-profile-web.png` | `002/private-profile-iphone.png` |
| `/profile/[username]/followers` и `/following` | Списки подписчиков и подписок | `002/follow-lists-web.png`    | `002/follow-lists-iphone.png`    |

## 003 · Подписки и доступ · Abdullo

| Экран                                      | Состояние                    | Файл Web                       | Файл iPhone                       |
| ------------------------------------------ | ---------------------------- | ------------------------------ | --------------------------------- |
| `/profile/[username]`                      | Подписка на открытый профиль | `003/follow-public-web.png`    | `003/follow-public-iphone.png`    |
| `/profile/[username]`                      | Ожидающая заявка             | `003/request-pending-web.png`  | `003/request-pending-iphone.png`  |
| `/follow-requests`                         | Входящие заявки и решение    | `003/requests-web.png`         | `003/requests-iphone.png`         |
| `/profile/[username]`, `/settings/profile` | Отписка и смена приватности  | `003/unfollow-privacy-web.png` | `003/unfollow-privacy-iphone.png` |

## 004 · Поиск пользователей · Abdullo

| Экран     | Состояние                 | Файл Web                     | Файл iPhone                     |
| --------- | ------------------------- | ---------------------------- | ------------------------------- |
| `/search` | Поиск по имени и username | `004/search-results-web.png` | `004/search-results-iphone.png` |
| `/search` | Пустая выдача             | `004/search-empty-web.png`   | `004/search-empty-iphone.png`   |
| `/search` | История и очистка         | `004/search-history-web.png` | `004/search-history-iphone.png` |

## 006 · Посты, карусели и архив · Murod

| Экран         | Состояние                     | Файл Web                      | Файл iPhone                      |
| ------------- | ----------------------------- | ----------------------------- | -------------------------------- |
| `/create`     | Создание одиночного поста     | `006/create-single-web.png`   | `006/create-single-iphone.png`   |
| `/create`     | Карусель и порядок файлов     | `006/create-carousel-web.png` | `006/create-carousel-iphone.png` |
| `/p/[postId]` | Меню автора и редактирование  | `006/author-menu-web.png`     | `006/author-menu-iphone.png`     |
| `/archive`    | Личный архив и восстановление | `006/archive-web.png`         | `006/archive-iphone.png`         |
| `/p/[postId]` | Окно «Поделиться»             | `006/share-web.png`           | `006/share-iphone.png`           |

## 007 · Лента, лайки и обсуждения · Murod

| Экран         | Состояние                            | Файл Web                   | Файл iPhone                   |
| ------------- | ------------------------------------ | -------------------------- | ----------------------------- |
| `/`           | Лента с публикациями и без них       | `007/feed-web.png`         | `007/feed-iphone.png`         |
| `/`           | Пост и лайк                          | `007/post-like-web.png`    | `007/post-like-iphone.png`    |
| `/p/[postId]` | Комментарии и ответы                 | `007/comments-web.png`     | `007/comments-iphone.png`     |
| `/p/[postId]` | Публикация с отключённым обсуждением | `007/comments-off-web.png` | `007/comments-off-iphone.png` |
| `/p/[postId]` | Список лайкнувших                    | `007/likes-list-web.png`   | `007/likes-list-iphone.png`   |

## 008 · Explore и личные закладки · Murod

| Экран                            | Состояние                          | Файл Web               | Файл iPhone               |
| -------------------------------- | ---------------------------------- | ---------------------- | ------------------------- |
| `/explore`                       | Сетка Explore и просмотр материала | `008/explore-web.png`  | `008/explore-iphone.png`  |
| `/p/[postId]`, `/reels/[reelId]` | Закладка на посте и Reel           | `008/bookmark-web.png` | `008/bookmark-iphone.png` |
| `/saved`                         | Личный список и пустое состояние   | `008/saved-web.png`    | `008/saved-iphone.png`    |

## 009 · Stories и Reels · Murod

| Экран                                    | Состояние                   | Файл Web                       | Файл iPhone                       |
| ---------------------------------------- | --------------------------- | ------------------------------ | --------------------------------- |
| `/create/story`, `/stories/[username]`   | Публикация и просмотр Story | `009/story-web.png`            | `009/story-iphone.png`            |
| `/archive/stories`                       | Личный архив историй        | `009/story-archive-web.png`    | `009/story-archive-iphone.png`    |
| `/create/reel`, `/reels`                 | Публикация и просмотр Reel  | `009/reel-web.png`             | `009/reel-iphone.png`             |
| `/stories/[username]`, `/reels/[reelId]` | Лайк и меню удаления        | `009/like-delete-menu-web.png` | `009/like-delete-menu-iphone.png` |
| `/stories/[username]`                    | Список зрителей Story       | `009/story-viewers-web.png`    | `009/story-viewers-iphone.png`    |

## 011 · Личные диалоги · Daler

| Экран                      | Состояние                                     | Файл Web                     | Файл iPhone                     |
| -------------------------- | --------------------------------------------- | ---------------------------- | ------------------------------- |
| `/direct`                  | Список диалогов                               | `011/chat-list-web.png`      | `011/chat-list-iphone.png`      |
| `/direct`                  | Начало диалога с открытым и закрытым профилем | `011/new-chat-web.png`       | `011/new-chat-iphone.png`       |
| `/direct/[conversationId]` | Чат с текстом, фото и голосовым сообщением    | `011/chat-web.png`           | `011/chat-iphone.png`           |
| `/direct/[conversationId]` | Реакции и прочтение                           | `011/reactions-seen-web.png` | `011/reactions-seen-iphone.png` |
| `/direct/[conversationId]` | История после отписки                         | `011/chat-blocked-web.png`   | `011/chat-blocked-iphone.png`   |

## 012 · Уведомления и доставка событий · Daler

| Экран            | Состояние                       | Файл Web                          | Файл iPhone                          |
| ---------------- | ------------------------------- | --------------------------------- | ------------------------------------ |
| `/notifications` | Раздел уведомлений со счётчиком | `012/notifications-web.png`       | `012/notifications-iphone.png`       |
| `/notifications` | Входящая заявка и её одобрение  | `012/request-approved-web.png`    | `012/request-approved-iphone.png`    |
| `/notifications` | Прочитанное уведомление         | `012/notification-read-web.png`   | `012/notification-read-iphone.png`   |
| `/notifications` | Пустой список                   | `012/notifications-empty-web.png` | `012/notifications-empty-iphone.png` |

## 013 · Загрузка и выдача медиа · Daler

| Экран                      | Состояние                                | Файл Web                   | Файл iPhone                   |
| -------------------------- | ---------------------------------------- | -------------------------- | ----------------------------- |
| `/create`                  | Выбор медиа и успешная загрузка          | `013/media-picker-web.png` | `013/media-picker-iphone.png` |
| `/create`                  | Форма с ошибкой размера или длительности | `013/media-error-web.png`  | `013/media-error-iphone.png`  |
| `/direct/[conversationId]` | Отказ в доступе к файлу                  | `013/media-denied-web.png` | `013/media-denied-iphone.png` |

## 014 · Навигация и визуальная приёмка · Abdullo

| Экран                 | Состояние                                  | Файл Web                          | Файл iPhone                          |
| --------------------- | ------------------------------------------ | --------------------------------- | ------------------------------------ |
| `/`                   | Навигация из ленты                         | `014/navigation-web.png`          | `014/navigation-iphone.png`          |
| `/profile/[username]` | Переходы в разделы профиля                 | `014/profile-links-web.png`       | `014/profile-links-iphone.png`       |
| любое окно            | Открытое модальное окно                    | `014/dialog-web.png`              | `014/dialog-iphone.png`              |
| `/`                   | Состояния загрузки, пустой выдачи и ошибки | `014/loading-empty-error-web.png` | `014/loading-empty-error-iphone.png` |
| несуществующий адрес  | Экран 404                                  | `014/not-found-web.png`           | `014/not-found-iphone.png`           |

## 015 · Язык и оформление · Daler

| Экран                   | Состояние                               | Файл Web                        | Файл iPhone                        |
| ----------------------- | --------------------------------------- | ------------------------------- | ---------------------------------- |
| `/settings/preferences` | Переключатель языка                     | `015/language-web.png`          | `015/language-iphone.png`          |
| `/settings/preferences` | Выбор темы                              | `015/theme-web.png`             | `015/theme-iphone.png`             |
| `/login`                | Форма с ошибкой в светлой и тёмной теме | `015/form-error-themes-web.png` | `015/form-error-themes-iphone.png` |
