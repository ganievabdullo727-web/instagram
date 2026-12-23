**Abdullo** · Ветка `feature/002-profile` · [Спецификация](spec.md) · [Ревью](review.md) · [Порядок работы](../../docs/step-4.md)

**Сервер этой задачи:** [файлы, функции и адреса](../../docs/backend.md#002--профиль). Логику пишите в service вместо `notReady`.

**Дизайн этой задачи:** [экраны и имена файлов](../../docs/samples/README.md#002--профиль--abdullo). Вёрстку делай только по снимкам из этой таблицы.

| Страница                                       | Экран                         | Компьютер                                                                                                                                 | iPhone                                                                                                                                                  | Android                                                                                                                                                   |
| ---------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/profile/[username]`                          | Свой профиль                  | [светлая](../../docs/samples/002/own-profile-web-light.png) · [тёмная](../../docs/samples/002/own-profile-web-dark.png)                   | [светлая](../../docs/samples/002/own-profile-iphone-web-light.png) · [тёмная](../../docs/samples/002/own-profile-iphone-web-dark.png)                   | [светлая](../../docs/samples/002/own-profile-android-web-light.png) · [тёмная](../../docs/samples/002/own-profile-android-web-dark.png)                   |
| `/profile/[username]`                          | Чужой открытый профиль        | [светлая](../../docs/samples/002/public-profile-web-light.png) · [тёмная](../../docs/samples/002/public-profile-web-dark.png)             | [светлая](../../docs/samples/002/public-profile-iphone-web-light.png) · [тёмная](../../docs/samples/002/public-profile-iphone-web-dark.png)             | [светлая](../../docs/samples/002/public-profile-android-web-light.png) · [тёмная](../../docs/samples/002/public-profile-android-web-dark.png)             |
| `/profile/[username]`                          | Закрытый профиль до одобрения | [светлая](../../docs/samples/002/private-profile-web-light.png) · [тёмная](../../docs/samples/002/private-profile-web-dark.png)           | [светлая](../../docs/samples/002/private-profile-iphone-web-light.png) · [тёмная](../../docs/samples/002/private-profile-iphone-web-dark.png)           | [светлая](../../docs/samples/002/private-profile-android-web-light.png) · [тёмная](../../docs/samples/002/private-profile-android-web-dark.png)           |
| `/profile/[username]`                          | Чужой профиль без входа       | [светлая](../../docs/samples/002/public-profile-guest-web-light.png) · [тёмная](../../docs/samples/002/public-profile-guest-web-dark.png) | [светлая](../../docs/samples/002/public-profile-guest-iphone-web-light.png) · [тёмная](../../docs/samples/002/public-profile-guest-iphone-web-dark.png) | [светлая](../../docs/samples/002/public-profile-guest-android-web-light.png) · [тёмная](../../docs/samples/002/public-profile-guest-android-web-dark.png) |
| `/profile/[username]/followers` и `/following` | Список подписчиков            | [светлая](../../docs/samples/002/follow-lists-web-light.png) · [тёмная](../../docs/samples/002/follow-lists-web-dark.png)                 | [светлая](../../docs/samples/002/follow-lists-iphone-web-light.png) · [тёмная](../../docs/samples/002/follow-lists-iphone-web-dark.png)                 | [светлая](../../docs/samples/002/follow-lists-android-web-light.png) · [тёмная](../../docs/samples/002/follow-lists-android-web-dark.png)                 |
| `/settings/profile`                            | Редактирование профиля        | [светлая](../../docs/samples/002/edit-profile-web-light.png) · [тёмная](../../docs/samples/002/edit-profile-web-dark.png)                 | [светлая](../../docs/samples/002/edit-profile-iphone-web-light.png) · [тёмная](../../docs/samples/002/edit-profile-iphone-web-dark.png)                 | [светлая](../../docs/samples/002/edit-profile-android-web-light.png) · [тёмная](../../docs/samples/002/edit-profile-android-web-dark.png)                 |

Снимка нет: сообщение, что имя уже занято. Не придумывай этот вид, спроси тимлида.

## Что получим

Владелец редактирует профиль. Посетитель видит только разрешённые поля, списки и контент.

## Подход и зависимости

Базовые поля и стабильный ID даёт 001. Разделить ответ для владельца, доступный профиль и ограниченную карточку. Применять решение 003 перед формированием ответа. Смена приватности проходит через 003, аватар через 013, список активных постов через 006. В 004 передавать только разрешённую карточку. Маршруты интерфейса — /profile/[username] и /settings/profile. Длинные списки отдавать частями по 20 с курсором из даты и ID, правило R-053 из [ТЗ](../../tz/TZ.md).

Предлагаемые пути — `apps/backend/src/modules/profile/`, `apps/frontend/src/features/profile/` и `packages/shared/src/profile.ts`. Типы экспортировать через общий пакет. До реализации сверить обе версии образцов из 014. При дополнении spec.md повторить согласования 2 и 3 этой функции.

## Как проверять

Сравнить один профиль из трёх сеансов — владелец, ожидающий решения и подписчик. Проверить сетевой ответ, включая отсутствие скрытых полей, и экран на 390 и 1440 пикселях.

## Матрица задач и тестов

- [ ] T1 002-AC1 002-AC2 Добавить чтение своего профиля и изменение разрешённых полей через PATCH /api/me/profile, владельца брать из сеанса. Тест: `apps/backend/test/profile.test.ts` — подмена владельца не меняет чужой профиль, изменения своего сохраняются при повторном чтении.
- [ ] T2 002-AC3 При переименовании использовать те же ограничения уникальности, формата и регистра букв, что при регистрации в 001. Тест: `apps/backend/test/profile.test.ts` — попытка занять чужой username, в том числе в другом регистре, и недопустимое имя отклонены, прежнее имя работает.
- [ ] T3 002-AC4 002-AC5 Сформировать закрытую карточку для GET /api/profiles/:username и ограничить запросы обоих списков. Тест: `apps/backend/test/profile.test.ts` — до заявки и при ожидании присутствуют только аватар, username, имя, биография и три счётчика, в ответах нет обложек, ссылок и записей списков.
- [ ] T4 002-AC6 002-AC7 Подключить счётчики, активные публикации и списки одобренных связей. Тест: `apps/backend/test/profile.test.ts` — владелец, подписчик и зритель открытого профиля получают разрешённое, чужие архив и закладки не выдаются.
- [ ] T5 002-AC1 002-AC3 Собрать форму профиля с выбором аватара и переключением приватности. Тест: `e2e/profile.spec.ts` — сменить все семь параметров, перезагрузить форму и проверить сохранение, затем показать ошибку занятого имени.
- [ ] T6 002-AC4 002-AC5 002-AC6 002-AC7 Собрать страницы собственного и чужого профиля, вкладки и переходы к спискам. Тест: `e2e/profile.spec.ts` — до решения видны ограниченные данные, после одобрения доступны списки и посты, после отписки они снова скрыты.
- [ ] T7 002-AC8 Отдавать вкладки «Публикации» и «Reels» отдельными списками через `/api/profiles/:username/posts` и `/reels`. Тест: `apps/backend/test/profile.test.ts`, `e2e/profile.spec.ts` — в каждой вкладке только активные материалы своего вида, без доступа оба списка закрыты.
- [ ] T8 002-AC9 Добавить копирование ссылки на профиль. Тест: `e2e/profile.spec.ts` — в буфере адрес профиля, второй аккаунт без подписки по этой ссылке видит только ограниченную карточку.

## Завершение

На шаге 5 для каждой строки сначала воспроизвести ожидаемое падение теста, затем внести минимальное изменение, повторить проверку и отметить задачу. Для ручных проверок зафиксировать исходное состояние и результат отдельно. В названии каждого теста указать ID проверяемого критерия в квадратных скобках. На шаге 6 собрать в `evidence.md` результаты по каждому критерию и четыре независимых направления ревью. Остановиться у четвёртых ворот до публикации.
