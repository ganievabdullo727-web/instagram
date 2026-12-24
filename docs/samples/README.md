# Снимки-образцы Instagram

По R-044 каждому экрану нужны два настоящих снимка: Instagram Web и Instagram для iPhone. Здесь перечислены все 54 состояния, это 108 файлов. Снимки сайта уже сделаны, их список ниже. В конце имени у них стоит тема: `-light` или `-dark`. Снимков из приложения для iPhone пока нет.

## Как сделать снимок

1. Снимает человек с тестового аккаунта. На снимке не должно быть чужих лиц, имён и переписок.
2. Файл положите в `docs/samples/<номер функции>/` под именем из таблицы.
3. Владелец функции заменяет «нет» в своём `spec.md` на ссылку, дату, размер окна, язык и тему.
4. После правки `spec.md` снова нужны вторые и третьи ворота этой функции. Поэтому снимки лучше добавить до `approve 2`.

Образец нельзя рисовать, генерировать или заменять снимком нашего приложения. Если такого экрана в Instagram нет, спросите тимлида и запишите решение в `spec.md`.

У функций 005 и 010 своих экранов нет.

## Уже снято без входа

Настоящие страницы instagram.com, 23 декабря 2026 года, русский язык. Снимки не изменены. Слово `guest` в имени означает вид без входа: после входа экран выглядит иначе.

### Dev 1 · Abdullo

| Экран                             | Функция | Компьютер, 1440 × 900                                                                               | iPhone, 390 × 844                                                                                                 | Android, 412 × 915                                                                                                  |
| --------------------------------- | ------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Вход                              | 001     | [светлая](001/login-web-light.png) · [тёмная](001/login-web-dark.png)                               | [светлая](001/login-iphone-web-light.png) · [тёмная](001/login-iphone-web-dark.png)                               | [светлая](001/login-android-web-light.png) · [тёмная](001/login-android-web-dark.png)                               |
| Регистрация                       | 001     | [светлая](001/register-web-light.png) · [тёмная](001/register-web-dark.png)                         | [светлая](001/register-iphone-web-light.png) · [тёмная](001/register-iphone-web-dark.png)                         | [светлая](001/register-android-web-light.png) · [тёмная](001/register-android-web-dark.png)                         |
| Регистрация, страница целиком     | 001     | [светлая](001/register-full-web-light.png) · [тёмная](001/register-full-web-dark.png)               | [светлая](001/register-full-iphone-web-light.png) · [тёмная](001/register-full-iphone-web-dark.png)               | [светлая](001/register-full-android-web-light.png) · [тёмная](001/register-full-android-web-dark.png)               |
| Регистрация, заполненное поле     | 001     | [светлая](001/register-field-web-light.png) · [тёмная](001/register-field-web-dark.png)             | [светлая](001/register-field-iphone-web-light.png) · [тёмная](001/register-field-iphone-web-dark.png)             | [светлая](001/register-field-android-web-light.png) · [тёмная](001/register-field-android-web-dark.png)             |
| Поиск аккаунта, если забыт пароль | 001     | [светлая](001/password-reset-web-light.png) · [тёмная](001/password-reset-web-dark.png)             | [светлая](001/password-reset-iphone-web-light.png) · [тёмная](001/password-reset-iphone-web-dark.png)             | [светлая](001/password-reset-android-web-light.png) · [тёмная](001/password-reset-android-web-dark.png)             |
| Чужой открытый профиль            | 002     | [светлая](002/public-profile-guest-web-light.png) · [тёмная](002/public-profile-guest-web-dark.png) | [светлая](002/public-profile-guest-iphone-web-light.png) · [тёмная](002/public-profile-guest-iphone-web-dark.png) | [светлая](002/public-profile-guest-android-web-light.png) · [тёмная](002/public-profile-guest-android-web-dark.png) |
| Экран 404                         | 014     | [светлая](014/not-found-web-light.png) · [тёмная](014/not-found-web-dark.png)                       | [светлая](014/not-found-iphone-web-light.png) · [тёмная](014/not-found-iphone-web-dark.png)                       | [светлая](014/not-found-android-web-light.png) · [тёмная](014/not-found-android-web-dark.png)                       |
| Вход, неверный пароль             | 001     | [светлая](001/login-error-web-light.png) · [тёмная](001/login-error-web-dark.png)                   | [светлая](001/login-error-iphone-web-light.png) · [тёмная](001/login-error-iphone-web-dark.png)                   | [светлая](001/login-error-android-web-light.png) · [тёмная](001/login-error-android-web-dark.png)                   |
| Регистрация, ошибка поля          | 001     | [светлая](001/register-error-web-light.png) · [тёмная](001/register-error-web-dark.png)             | [светлая](001/register-error-iphone-web-light.png) · [тёмная](001/register-error-iphone-web-dark.png)             | [светлая](001/register-error-android-web-light.png) · [тёмная](001/register-error-android-web-dark.png)             |
| Регистрация, имя уже занято       | 002     | [светлая](002/username-taken-web-light.png) · [тёмная](002/username-taken-web-dark.png)             | нет                                                                                                               | нет                                                                                                                 |

### Dev 2 · Murod

| Экран                      | Функция | Компьютер, 1440 × 900                                                                   | iPhone, 390 × 844                                                                                   | Android, 412 × 915                                                                                    |
| -------------------------- | ------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Публикация с комментариями | 007     | [светлая](007/comments-guest-web-light.png) · [тёмная](007/comments-guest-web-dark.png) | нет                                                                                                 | нет                                                                                                   |
| Explore                    | 008     | [светлая](008/explore-guest-web-light.png) · [тёмная](008/explore-guest-web-dark.png)   | [светлая](008/explore-guest-iphone-web-light.png) · [тёмная](008/explore-guest-iphone-web-dark.png) | [светлая](008/explore-guest-android-web-light.png) · [тёмная](008/explore-guest-android-web-dark.png) |

### Dev 3 · Daler

Без входа Instagram не показывает чаты, уведомления и настройки.

### Чего эти снимки не закрывают

- Телефонные снимки — это сайт Instagram в режиме iPhone и Android в Chrome, а не приложение. Для R-044 нужны снимки приложения с настоящего iPhone.
- Ошибка занятого имени снята только с компьютера: на телефоне кадр обрезался.
- Экрана «Поиск аккаунта» нет в наших 26 страницах. Снимок показывает стиль, новую страницу по нему не делаем.

## После входа, личное заменено

Настоящие экраны instagram.com после входа, 23 и 24 декабря 2026 года, русский язык. Расположение, иконки, цвета и подписи кнопок принадлежат Instagram.

- Размер окна: компьютер — 1440 × 900 или 1280 × 800, iPhone — 390 × 844, Android — 412 × 915. Картинка бывает больше окна в 1,25 раза, поэтому отступы бери из классов в [правилах кода](../code-rules.md), а не меряй по картинке. Часть старых снимков ниже по высоте.
- Настоящие: публичные профили, посты, видео, подписи и отмеченные галочкой комментаторы.
- Вымышленные: владелец аккаунта, чаты, уведомления и частные люди. Репозиторий открытый, их согласия нет.
- В Explore, сохранённом, историях, создании поста и архиве стоят снимки NASA вместо личных фото.
- В чатах и под некоторыми окнами вместо чужих фото осталась цветная заливка. В приложении на её месте настоящее медиа.
- Редкие состояния сняты на настоящем сайте, но ответ сервера в них подменён в браузере. В аккаунт ничего не отправлено. Так сняты заявки, меню автора, редактирование, отключённые комментарии, пустые списки, лайк истории, зрители, закрытый чат, одобрение заявки и ошибка страницы. У ошибки размера подменён только размер файла. Интерфейс, тексты и цвета во всех случаях принадлежат Instagram.

### Dev 1 · Abdullo · после входа

#### 001

| Страница   | Экран          | Компьютер                                                                         | iPhone | Android |
| ---------- | -------------- | --------------------------------------------------------------------------------- | ------ | ------- |
| меню «Ещё» | Меню с выходом | [светлая](001/logout-menu-web-light.png) · [тёмная](001/logout-menu-web-dark.png) | нет    | нет     |

#### 002

| Страница                                       | Экран                         | Компьютер                                                                                 | iPhone                                                                                                  | Android                                                                                                   |
| ---------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `/profile/[username]`                          | Свой профиль                  | [светлая](002/own-profile-web-light.png) · [тёмная](002/own-profile-web-dark.png)         | [светлая](002/own-profile-iphone-web-light.png) · [тёмная](002/own-profile-iphone-web-dark.png)         | [светлая](002/own-profile-android-web-light.png) · [тёмная](002/own-profile-android-web-dark.png)         |
| `/profile/[username]`                          | Чужой открытый профиль        | [светлая](002/public-profile-web-light.png) · [тёмная](002/public-profile-web-dark.png)   | [светлая](002/public-profile-iphone-web-light.png) · [тёмная](002/public-profile-iphone-web-dark.png)   | [светлая](002/public-profile-android-web-light.png) · [тёмная](002/public-profile-android-web-dark.png)   |
| `/profile/[username]`                          | Закрытый профиль до одобрения | [светлая](002/private-profile-web-light.png) · [тёмная](002/private-profile-web-dark.png) | [светлая](002/private-profile-iphone-web-light.png) · [тёмная](002/private-profile-iphone-web-dark.png) | [светлая](002/private-profile-android-web-light.png) · [тёмная](002/private-profile-android-web-dark.png) |
| `/profile/[username]/followers` и `/following` | Список подписчиков            | [светлая](002/follow-lists-web-light.png) · [тёмная](002/follow-lists-web-dark.png)       | [светлая](002/follow-lists-iphone-web-light.png) · [тёмная](002/follow-lists-iphone-web-dark.png)       | [светлая](002/follow-lists-android-web-light.png) · [тёмная](002/follow-lists-android-web-dark.png)       |
| `/settings/profile`                            | Редактирование профиля        | [светлая](002/edit-profile-web-light.png) · [тёмная](002/edit-profile-web-dark.png)       | [светлая](002/edit-profile-iphone-web-light.png) · [тёмная](002/edit-profile-iphone-web-dark.png)       | [светлая](002/edit-profile-android-web-light.png) · [тёмная](002/edit-profile-android-web-dark.png)       |

#### 003

| Страница              | Экран                           | Компьютер                                                                                   | iPhone                                                                                                    | Android                                                                                                     |
| --------------------- | ------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `/settings/profile`   | Переключатель закрытого профиля | [светлая](003/unfollow-privacy-web-light.png) · [тёмная](003/unfollow-privacy-web-dark.png) | [светлая](003/unfollow-privacy-iphone-web-light.png) · [тёмная](003/unfollow-privacy-iphone-web-dark.png) | [светлая](003/unfollow-privacy-android-web-light.png) · [тёмная](003/unfollow-privacy-android-web-dark.png) |
| `/profile/[username]` | Подписка оформлена              | [светлая](003/follow-public-web-light.png) · [тёмная](003/follow-public-web-dark.png)       | [светлая](003/follow-public-iphone-web-light.png) · [тёмная](003/follow-public-iphone-web-dark.png)       | [светлая](003/follow-public-android-web-light.png) · [тёмная](003/follow-public-android-web-dark.png)       |
| `/profile/[username]` | Меню с отменой подписки         | [светлая](003/unfollow-menu-web-light.png) · [тёмная](003/unfollow-menu-web-dark.png)       | [светлая](003/unfollow-menu-iphone-web-light.png) · [тёмная](003/unfollow-menu-iphone-web-dark.png)       | [светлая](003/unfollow-menu-android-web-light.png) · [тёмная](003/unfollow-menu-android-web-dark.png)       |
| `/profile/[username]` | Заявка отправлена, ждёт ответа  | [светлая](003/request-pending-web-light.png) · [тёмная](003/request-pending-web-dark.png)   | [светлая](003/request-pending-iphone-web-light.png) · [тёмная](003/request-pending-iphone-web-dark.png)   | [светлая](003/request-pending-android-web-light.png) · [тёмная](003/request-pending-android-web-dark.png)   |
| `/follow-requests`    | Входящие заявки и решение       | [светлая](003/requests-web-light.png) · [тёмная](003/requests-web-dark.png)                 | [светлая](003/requests-iphone-web-light.png) · [тёмная](003/requests-iphone-web-dark.png)                 | [светлая](003/requests-android-web-light.png) · [тёмная](003/requests-android-web-dark.png)                 |

#### 004

| Страница  | Экран             | Компьютер                                                                               | iPhone                                                                                                | Android                                                                                                 |
| --------- | ----------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `/search` | Результаты поиска | [светлая](004/search-results-web-light.png) · [тёмная](004/search-results-web-dark.png) | [светлая](004/search-results-iphone-web-light.png) · [тёмная](004/search-results-iphone-web-dark.png) | [светлая](004/search-results-android-web-light.png) · [тёмная](004/search-results-android-web-dark.png) |
| `/search` | Ничего не найдено | [светлая](004/search-empty-web-light.png) · [тёмная](004/search-empty-web-dark.png)     | [светлая](004/search-empty-iphone-web-light.png) · [тёмная](004/search-empty-iphone-web-dark.png)     | [светлая](004/search-empty-android-web-light.png) · [тёмная](004/search-empty-android-web-dark.png)     |
| `/search` | История и очистка | [светлая](004/search-history-web-light.png) · [тёмная](004/search-history-web-dark.png) | [светлая](004/search-history-iphone-web-light.png) · [тёмная](004/search-history-iphone-web-dark.png) | [светлая](004/search-history-android-web-light.png) · [тёмная](004/search-history-android-web-dark.png) |
| `/search` | Ошибка загрузки   | [светлая](014/page-error-web-light.png) · [тёмная](014/page-error-web-dark.png)         | [светлая](014/page-error-iphone-web-light.png) · [тёмная](014/page-error-iphone-web-dark.png)         | [светлая](014/page-error-android-web-light.png) · [тёмная](014/page-error-android-web-dark.png)         |

#### 014

| Страница    | Экран                       | Компьютер                                                                       | iPhone                                                                                        | Android                                                                                         |
| ----------- | --------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `/settings` | Список настроек на телефоне | нет                                                                             | [светлая](014/settings-iphone-web-light.png) · [тёмная](014/settings-iphone-web-dark.png)     | [светлая](014/settings-android-web-light.png) · [тёмная](014/settings-android-web-dark.png)     |
| любая       | Загрузка                    | [светлая](014/loading-web-light.png) · [тёмная](014/loading-web-dark.png)       | [светлая](014/loading-iphone-web-light.png) · [тёмная](014/loading-iphone-web-dark.png)       | [светлая](014/loading-android-web-light.png) · [тёмная](014/loading-android-web-dark.png)       |
| любая       | Общая ошибка страницы       | [светлая](014/page-error-web-light.png) · [тёмная](014/page-error-web-dark.png) | [светлая](014/page-error-iphone-web-light.png) · [тёмная](014/page-error-iphone-web-dark.png) | [светлая](014/page-error-android-web-light.png) · [тёмная](014/page-error-android-web-dark.png) |

### Dev 2 · Murod · после входа

#### 006

| Страница      | Экран                         | Компьютер                                                                                 | iPhone                                                                                                  | Android                                                                                                   |
| ------------- | ----------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `/create`     | Создание публикации           | [светлая](006/create-single-web-light.png) · [тёмная](006/create-single-web-dark.png)     | [светлая](006/create-single-iphone-web-light.png) · [тёмная](006/create-single-iphone-web-dark.png)     | [светлая](006/create-single-android-web-light.png) · [тёмная](006/create-single-android-web-dark.png)     |
| `/create`     | Несколько файлов и их порядок | [светлая](006/create-carousel-web-light.png) · [тёмная](006/create-carousel-web-dark.png) | [светлая](006/create-carousel-iphone-web-light.png) · [тёмная](006/create-carousel-iphone-web-dark.png) | [светлая](006/create-carousel-android-web-light.png) · [тёмная](006/create-carousel-android-web-dark.png) |
| `/create`     | Обрезка фото                  | [светлая](006/create-edit-web-light.png) · [тёмная](006/create-edit-web-dark.png)         | [светлая](006/create-edit-iphone-web-light.png) · [тёмная](006/create-edit-iphone-web-dark.png)         | [светлая](006/create-edit-android-web-light.png) · [тёмная](006/create-edit-android-web-dark.png)         |
| `/create`     | Подпись и место               | [светлая](006/create-caption-web-light.png) · [тёмная](006/create-caption-web-dark.png)   | [светлая](006/create-caption-iphone-web-light.png) · [тёмная](006/create-caption-iphone-web-dark.png)   | [светлая](006/create-caption-android-web-light.png) · [тёмная](006/create-caption-android-web-dark.png)   |
| `/p/[postId]` | Окно «Поделиться»             | [светлая](006/share-web-light.png) · [тёмная](006/share-web-dark.png)                     | [светлая](006/share-iphone-web-light.png) · [тёмная](006/share-iphone-web-dark.png)                     | [светлая](006/share-android-web-light.png) · [тёмная](006/share-android-web-dark.png)                     |
| `/p/[postId]` | Меню автора                   | [светлая](006/author-menu-web-light.png) · [тёмная](006/author-menu-web-dark.png)         | [светлая](006/author-menu-iphone-web-light.png) · [тёмная](006/author-menu-iphone-web-dark.png)         | [светлая](006/author-menu-android-web-light.png) · [тёмная](006/author-menu-android-web-dark.png)         |
| `/p/[postId]` | Редактирование публикации     | [светлая](006/edit-post-web-light.png) · [тёмная](006/edit-post-web-dark.png)             | нет                                                                                                     | нет                                                                                                       |

#### 007

| Страница      | Экран                       | Компьютер                                                                           | iPhone                                                                                            | Android                                                                                             |
| ------------- | --------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `/`           | Лента                       | [светлая](007/feed-web-light.png) · [тёмная](007/feed-web-dark.png)                 | [светлая](007/feed-iphone-web-light.png) · [тёмная](007/feed-iphone-web-dark.png)                 | [светлая](007/feed-android-web-light.png) · [тёмная](007/feed-android-web-dark.png)                 |
| `/`           | Публикация и кнопки под ней | нет                                                                                 | [светлая](007/post-like-iphone-web-light.png) · [тёмная](007/post-like-iphone-web-dark.png)       | [светлая](007/post-like-android-web-light.png) · [тёмная](007/post-like-android-web-dark.png)       |
| `/p/[postId]` | Публикация с комментариями  | [светлая](007/comments-web-light.png) · [тёмная](007/comments-web-dark.png)         | [светлая](007/comments-iphone-web-light.png) · [тёмная](007/comments-iphone-web-dark.png)         | [светлая](007/comments-android-web-light.png) · [тёмная](007/comments-android-web-dark.png)         |
| `/p/[postId]` | Список лайкнувших           | [светлая](007/likes-list-web-light.png) · [тёмная](007/likes-list-web-dark.png)     | [светлая](007/likes-list-iphone-web-light.png) · [тёмная](007/likes-list-iphone-web-dark.png)     | [светлая](007/likes-list-android-web-light.png) · [тёмная](007/likes-list-android-web-dark.png)     |
| `/`           | Пустая лента                | [светлая](007/feed-empty-web-light.png) · [тёмная](007/feed-empty-web-dark.png)     | [светлая](007/feed-empty-iphone-web-light.png) · [тёмная](007/feed-empty-iphone-web-dark.png)     | [светлая](007/feed-empty-android-web-light.png) · [тёмная](007/feed-empty-android-web-dark.png)     |
| `/p/[postId]` | Комментарии отключены       | [светлая](007/comments-off-web-light.png) · [тёмная](007/comments-off-web-dark.png) | [светлая](007/comments-off-iphone-web-light.png) · [тёмная](007/comments-off-iphone-web-dark.png) | [светлая](007/comments-off-android-web-light.png) · [тёмная](007/comments-off-android-web-dark.png) |

#### 008

| Страница      | Экран                      | Компьютер                                                                         | iPhone                                                                                          | Android                                                                                           |
| ------------- | -------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `/explore`    | Сетка Explore              | [светлая](008/explore-web-light.png) · [тёмная](008/explore-web-dark.png)         | [светлая](008/explore-iphone-web-light.png) · [тёмная](008/explore-iphone-web-dark.png)         | [светлая](008/explore-android-web-light.png) · [тёмная](008/explore-android-web-dark.png)         |
| `/saved`      | Сохранённое                | [светлая](008/saved-web-light.png) · [тёмная](008/saved-web-dark.png)             | [светлая](008/saved-iphone-web-light.png) · [тёмная](008/saved-iphone-web-dark.png)             | [светлая](008/saved-android-web-light.png) · [тёмная](008/saved-android-web-dark.png)             |
| `/saved`      | Все сохранённые публикации | [светлая](008/saved-list-web-light.png) · [тёмная](008/saved-list-web-dark.png)   | [светлая](008/saved-list-iphone-web-light.png) · [тёмная](008/saved-list-iphone-web-dark.png)   | [светлая](008/saved-list-android-web-light.png) · [тёмная](008/saved-list-android-web-dark.png)   |
| `/p/[postId]` | Нажатая закладка           | [светлая](008/bookmark-web-light.png) · [тёмная](008/bookmark-web-dark.png)       | [светлая](008/bookmark-iphone-web-light.png) · [тёмная](008/bookmark-iphone-web-dark.png)       | [светлая](008/bookmark-android-web-light.png) · [тёмная](008/bookmark-android-web-dark.png)       |
| `/saved`      | Пустой список сохранённого | [светлая](008/saved-empty-web-light.png) · [тёмная](008/saved-empty-web-dark.png) | [светлая](008/saved-empty-iphone-web-light.png) · [тёмная](008/saved-empty-iphone-web-dark.png) | [светлая](008/saved-empty-android-web-light.png) · [тёмная](008/saved-empty-android-web-dark.png) |

#### 009

| Страница                     | Экран                          | Компьютер                                                                                   | iPhone                                                                                                    | Android                                                                                                     |
| ---------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `/reels` и `/reels/[reelId]` | Reel                           | [светлая](009/reel-web-light.png) · [тёмная](009/reel-web-dark.png)                         | [светлая](009/reel-iphone-web-light.png) · [тёмная](009/reel-iphone-web-dark.png)                         | [светлая](009/reel-android-web-light.png) · [тёмная](009/reel-android-web-dark.png)                         |
| `/archive/stories`           | Архив историй                  | [светлая](009/story-archive-web-light.png) · [тёмная](009/story-archive-web-dark.png)       | [светлая](009/story-archive-iphone-web-light.png) · [тёмная](009/story-archive-iphone-web-dark.png)       | [светлая](009/story-archive-android-web-light.png) · [тёмная](009/story-archive-android-web-dark.png)       |
| `/stories/[username]`        | Просмотр истории, вид автора   | [светлая](009/story-web-light.png)                                                          | [светлая](009/story-iphone-web-light.png)                                                                 | [светлая](009/story-android-web-light.png)                                                                  |
| `/stories/[username]`        | Меню своей истории с удалением | [светлая](009/like-delete-menu-web-light.png) · [тёмная](009/like-delete-menu-web-dark.png) | [светлая](009/like-delete-menu-iphone-web-light.png) · [тёмная](009/like-delete-menu-iphone-web-dark.png) | [светлая](009/like-delete-menu-android-web-light.png) · [тёмная](009/like-delete-menu-android-web-dark.png) |
| `/stories/[username]`        | Чужая история: ответ и лайк    | [светлая](009/story-like-web-light.png)                                                     | [светлая](009/story-like-iphone-web-light.png)                                                            | [светлая](009/story-like-android-web-light.png)                                                             |
| `/stories/[username]`        | Список зрителей своей истории  | [светлая](009/story-viewers-web-light.png) · [тёмная](009/story-viewers-web-dark.png)       | [светлая](009/story-viewers-iphone-web-light.png) · [тёмная](009/story-viewers-iphone-web-dark.png)       | [светлая](009/story-viewers-android-web-light.png) · [тёмная](009/story-viewers-android-web-dark.png)       |

### Dev 3 · Daler · после входа

#### 011

| Страница                   | Экран                                    | Компьютер                                                                               | iPhone                                                                                                | Android                                                                                                 |
| -------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `/direct`                  | Список диалогов                          | [светлая](011/chat-list-web-light.png) · [тёмная](011/chat-list-web-dark.png)           | [светлая](011/chat-list-iphone-web-light.png) · [тёмная](011/chat-list-iphone-web-dark.png)           | [светлая](011/chat-list-android-web-light.png) · [тёмная](011/chat-list-android-web-dark.png)           |
| `/direct`                  | Новый диалог                             | [светлая](011/new-chat-web-light.png) · [тёмная](011/new-chat-web-dark.png)             | [светлая](011/new-chat-iphone-web-light.png) · [тёмная](011/new-chat-iphone-web-dark.png)             | [светлая](011/new-chat-android-web-light.png) · [тёмная](011/new-chat-android-web-dark.png)             |
| `/direct/[conversationId]` | Чат с пересланным Reel                   | [светлая](011/chat-web-light.png) · [тёмная](011/chat-web-dark.png)                     | [светлая](011/chat-iphone-web-light.png) · [тёмная](011/chat-iphone-web-dark.png)                     | [светлая](011/chat-android-web-light.png) · [тёмная](011/chat-android-web-dark.png)                     |
| `/direct/[conversationId]` | Чат с текстом, реакциями и «Просмотрено» | [светлая](011/reactions-seen-web-light.png) · [тёмная](011/reactions-seen-web-dark.png) | [светлая](011/reactions-seen-iphone-web-light.png) · [тёмная](011/reactions-seen-iphone-web-dark.png) | [светлая](011/reactions-seen-android-web-light.png) · [тёмная](011/reactions-seen-android-web-dark.png) |
| `/direct/[conversationId]` | Голосовое сообщение                      | [светлая](011/voice-web-light.png) · [тёмная](011/voice-web-dark.png)                   | [светлая](011/voice-iphone-web-light.png) · [тёмная](011/voice-iphone-web-dark.png)                   | [светлая](011/voice-android-web-light.png) · [тёмная](011/voice-android-web-dark.png)                   |
| `/direct/[conversationId]` | История после отписки, отправка закрыта  | [светлая](011/chat-blocked-web-light.png) · [тёмная](011/chat-blocked-web-dark.png)     | [светлая](011/chat-blocked-iphone-web-light.png) · [тёмная](011/chat-blocked-iphone-web-dark.png)     | [светлая](011/chat-blocked-android-web-light.png) · [тёмная](011/chat-blocked-android-web-dark.png)     |

#### 012

| Страница         | Экран           | Компьютер                                                                                         | iPhone                                                                                                          | Android                                                                                                           |
| ---------------- | --------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `/notifications` | Уведомления     | [светлая](012/notifications-web-light.png) · [тёмная](012/notifications-web-dark.png)             | [светлая](012/notifications-iphone-web-light.png) · [тёмная](012/notifications-iphone-web-dark.png)             | [светлая](012/notifications-android-web-light.png) · [тёмная](012/notifications-android-web-dark.png)             |
| `/notifications` | Входящая заявка | [светлая](003/requests-web-light.png) · [тёмная](003/requests-web-dark.png)                       | [светлая](003/requests-iphone-web-light.png) · [тёмная](003/requests-iphone-web-dark.png)                       | [светлая](003/requests-android-web-light.png) · [тёмная](003/requests-android-web-dark.png)                       |
| `/notifications` | Заявка одобрена | [светлая](012/request-approved-web-light.png) · [тёмная](012/request-approved-web-dark.png)       | [светлая](012/request-approved-iphone-web-light.png) · [тёмная](012/request-approved-iphone-web-dark.png)       | [светлая](012/request-approved-android-web-light.png) · [тёмная](012/request-approved-android-web-dark.png)       |
| `/notifications` | Пустой список   | [светлая](012/notifications-empty-web-light.png) · [тёмная](012/notifications-empty-web-dark.png) | [светлая](012/notifications-empty-iphone-web-light.png) · [тёмная](012/notifications-empty-iphone-web-dark.png) | [светлая](012/notifications-empty-android-web-light.png) · [тёмная](012/notifications-empty-android-web-dark.png) |

#### 013

| Страница                   | Экран                  | Компьютер                                                                                 | iPhone                                                                                                  | Android                                                                                                   |
| -------------------------- | ---------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `/create`                  | Файл не поддерживается | [светлая](013/media-error-web-light.png) · [тёмная](013/media-error-web-dark.png)         | [светлая](013/media-error-iphone-web-light.png) · [тёмная](013/media-error-iphone-web-dark.png)         | [светлая](013/media-error-android-web-light.png) · [тёмная](013/media-error-android-web-dark.png)         |
| `/create`                  | Файл слишком большой   | [светлая](013/media-too-big-web-light.png) · [тёмная](013/media-too-big-web-dark.png)     | [светлая](013/media-too-big-iphone-web-light.png) · [тёмная](013/media-too-big-iphone-web-dark.png)     | [светлая](013/media-too-big-android-web-light.png) · [тёмная](013/media-too-big-android-web-dark.png)     |
| `/create`                  | Видео слишком короткое | [светлая](013/media-too-short-web-light.png) · [тёмная](013/media-too-short-web-dark.png) | [светлая](013/media-too-short-iphone-web-light.png) · [тёмная](013/media-too-short-iphone-web-dark.png) | [светлая](013/media-too-short-android-web-light.png) · [тёмная](013/media-too-short-android-web-dark.png) |
| `/direct/[conversationId]` | Файл недоступен        | [светлая](014/not-found-web-light.png) · [тёмная](014/not-found-web-dark.png)             | [светлая](014/not-found-iphone-web-light.png) · [тёмная](014/not-found-iphone-web-dark.png)             | [светлая](014/not-found-android-web-light.png) · [тёмная](014/not-found-android-web-dark.png)             |

#### 015

| Страница                | Экран                        | Компьютер                                                                         | iPhone                                                                                          | Android                                                                                           |
| ----------------------- | ---------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `/settings/preferences` | Выбор языка                  | [светлая](015/language-web-light.png) · [тёмная](015/language-web-dark.png)       | [светлая](015/language-iphone-web-light.png) · [тёмная](015/language-iphone-web-dark.png)       | [светлая](015/language-android-web-light.png) · [тёмная](015/language-android-web-dark.png)       |
| `/settings/preferences` | Переключатель темы           | [светлая](015/theme-web-light.png) · [тёмная](015/theme-web-dark.png)             | [светлая](015/theme-iphone-web-light.png) · [тёмная](015/theme-iphone-web-dark.png)             | [светлая](015/theme-android-web-light.png) · [тёмная](015/theme-android-web-dark.png)             |
| `/login`                | Форма с ошибкой в двух темах | [светлая](001/login-error-web-light.png) · [тёмная](001/login-error-web-dark.png) | [светлая](001/login-error-iphone-web-light.png) · [тёмная](001/login-error-iphone-web-dark.png) | [светлая](001/login-error-android-web-light.png) · [тёмная](001/login-error-android-web-dark.png) |

### Чего нет на сайте Instagram

- 001: смена пароля открывается только после подтверждения личности владельцем аккаунта. На телефоне нет меню «Ещё». Строка «Снимка нет» в плане 001 старая: ошибки входа и регистрации уже сняты и лежат выше. План 001 согласован, поэтому его не меняли.
- 002: ошибка занятого имени снята на форме регистрации. На телефоне бери тот же текст и тот же красный цвет.
- 004: своего экрана ошибки у поиска нет, Instagram оставляет пустую страницу. Образец — общая ошибка из 014.
- 006: архива публикаций на сайте нет, есть только архив историй в 009. На телефоне в меню автора нет пункта «Редактировать». На сайте с телефона можно выбрать только одно фото, поэтому первый шаг и несколько файлов сняты с компьютерного окна в ширину телефона. Обрезка и подпись — настоящие мобильные экраны.
- 009: экран истории одинаково тёмный в обеих темах, поэтому у него один снимок.
- 013: отдельного экрана отказа у файла нет, закрытый материал Instagram показывает страницей «недоступно».

Для 001 и архива публикаций нужно приложение на телефоне. До решения тимлида этот вид не придумывайте.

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
