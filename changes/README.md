# Функции и работа по ним

Каждая папка содержит три связанных документа: `spec.md` — проверяемое поведение, `review.md` — независимое ревью, `plan.md` — задачи и тесты. Текущие владельцы взяты из [плана шага 4](../docs/step-4.md). Ограничения по папкам и общим файлам описаны в [карте владения](../docs/ownership.md).

| ID  | Функция                        | Владелец | Документы                                                                                                     |
| --- | ------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------- |
| 001 | Аккаунт и сеанс                | Abdullo  | [spec](001-account/spec.md) · [review](001-account/review.md) · [plan](001-account/plan.md)                   |
| 002 | Профиль                        | Abdullo  | [spec](002-profile/spec.md) · [review](002-profile/review.md) · [plan](002-profile/plan.md)                   |
| 003 | Подписки и доступ              | Abdullo  | [spec](003-access/spec.md) · [review](003-access/review.md) · [plan](003-access/plan.md)                      |
| 004 | Поиск пользователей            | Abdullo  | [spec](004-search/spec.md) · [review](004-search/review.md) · [plan](004-search/plan.md)                      |
| 005 | Запуск и демонстрация          | Abdullo  | [spec](005-delivery/spec.md) · [review](005-delivery/review.md) · [plan](005-delivery/plan.md)                |
| 006 | Посты, карусели и архив        | Murod    | [spec](006-posts/spec.md) · [review](006-posts/review.md) · [plan](006-posts/plan.md)                         |
| 007 | Лента и обсуждения             | Murod    | [spec](007-feed/spec.md) · [review](007-feed/review.md) · [plan](007-feed/plan.md)                            |
| 008 | Explore и закладки             | Murod    | [spec](008-explore/spec.md) · [review](008-explore/review.md) · [plan](008-explore/plan.md)                   |
| 009 | Stories и Reels                | Murod    | [spec](009-stories-reels/spec.md) · [review](009-stories-reels/review.md) · [plan](009-stories-reels/plan.md) |
| 010 | Данные для демонстрации        | Murod    | [spec](010-seed/spec.md) · [review](010-seed/review.md) · [plan](010-seed/plan.md)                            |
| 011 | Личные диалоги                 | Daler    | [spec](011-direct/spec.md) · [review](011-direct/review.md) · [plan](011-direct/plan.md)                      |
| 012 | Уведомления и события          | Daler    | [spec](012-notifications/spec.md) · [review](012-notifications/review.md) · [plan](012-notifications/plan.md) |
| 013 | Загрузка и выдача медиа        | Daler    | [spec](013-media/spec.md) · [review](013-media/review.md) · [plan](013-media/plan.md)                         |
| 014 | Навигация и визуальная приёмка | Daler    | [spec](014-interface/spec.md) · [review](014-interface/review.md) · [plan](014-interface/plan.md)             |
| 015 | Язык и оформление              | Daler    | [spec](015-preferences/spec.md) · [review](015-preferences/review.md) · [plan](015-preferences/plan.md)       |

## Текущий статус

Документы и планы функций подготовлены. Реализация функций ещё не начата. Перед работой над каждой функцией команда сверяет её спецификацию и план и проходит третьи ворота по правилам [AW](../docs/workflow.md). В [матрице приёмки](../docs/acceptance.md) указаны будущие проверки; перечисленные тестовые файлы появятся при реализации.
