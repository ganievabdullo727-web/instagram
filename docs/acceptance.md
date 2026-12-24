# Матрица приёмки · Instagram

Читать слева направо. Одна задача может проверять несколько критериев. Номер задачи уникален внутри плана. Часть тестовых файлов уже создана. Строка матрицы показывает запланированную проверку. Для подтверждения результата нужен отчёт по критерию. И1 и И2 — совместные задачи из раздела [«Интеграция»](step-4.md#интеграция), они обязательны при общей сборке.

## 001 · Аккаунт и сеанс · Abdullo

[Спецификация](../changes/001-account/spec.md) · [План](../changes/001-account/plan.md)

| Требование | Критерий | Задачи     | Проверка                                                                                   |
| ---------- | -------- | ---------- | ------------------------------------------------------------------------------------------ |
| R-001      | 001-AC1  | T1, T9     | `apps/backend/test/account.test.ts`, `e2e/account.spec.ts`                                 |
| R-001      | 001-AC2  | T1, T3     | `apps/backend/test/account.test.ts`, `apps/frontend/src/features/account/account.test.tsx` |
| R-001      | 001-AC3  | T2         | `apps/backend/test/account.test.ts`                                                        |
| R-002      | 001-AC4  | T4, T9     | `apps/backend/test/account.test.ts`, `e2e/account.spec.ts`                                 |
| R-002      | 001-AC5  | T4         | `apps/backend/test/account.test.ts`                                                        |
| R-003      | 001-AC6  | T3, И1     | `apps/frontend/src/features/account/account.test.tsx`, `e2e/account.spec.ts`               |
| R-003      | 001-AC7  | T5, И1     | `apps/backend/test/account.test.ts`, `e2e/account.spec.ts`                                 |
| R-004      | 001-AC8  | T6         | `apps/backend/test/account.test.ts`                                                        |
| R-004      | 001-AC9  | T6, T9     | `apps/backend/test/account.test.ts`, `e2e/account.spec.ts`                                 |
| R-004      | 001-AC10 | T7, T9, И1 | `apps/backend/test/account.test.ts`, `e2e/account.spec.ts`                                 |
| R-049      | 001-AC11 | T10        | `apps/backend/test/account.test.ts`                                                        |
| R-049      | 001-AC12 | T11        | `apps/backend/test/account.test.ts`                                                        |
| R-049      | 001-AC13 | T12        | `apps/backend/test/account.test.ts`                                                        |

## 002 · Профиль · Abdullo

[Спецификация](../changes/002-profile/spec.md) · [План](../changes/002-profile/plan.md)

| Требование | Критерий | Задачи | Проверка                                                   |
| ---------- | -------- | ------ | ---------------------------------------------------------- |
| R-005      | 002-AC1  | T1, T5 | `apps/backend/test/profile.test.ts`, `e2e/profile.spec.ts` |
| R-005      | 002-AC2  | T1     | `apps/backend/test/profile.test.ts`                        |
| R-005      | 002-AC3  | T2, T5 | `apps/backend/test/profile.test.ts`, `e2e/profile.spec.ts` |
| R-006      | 002-AC4  | T3, T6 | `apps/backend/test/profile.test.ts`, `e2e/profile.spec.ts` |
| R-006      | 002-AC5  | T3, T6 | `apps/backend/test/profile.test.ts`, `e2e/profile.spec.ts` |
| R-006      | 002-AC6  | T4, T6 | `apps/backend/test/profile.test.ts`, `e2e/profile.spec.ts` |
| R-007      | 002-AC7  | T4, T6 | `apps/backend/test/profile.test.ts`, `e2e/profile.spec.ts` |
| R-050      | 002-AC8  | T7     | `apps/backend/test/profile.test.ts`, `e2e/profile.spec.ts` |
| R-050      | 002-AC9  | T8     | `e2e/profile.spec.ts`                                      |

## 003 · Подписки и доступ · Abdullo

[Спецификация](../changes/003-access/spec.md) · [План](../changes/003-access/plan.md)

| Требование | Критерий | Задачи     | Проверка                                                 |
| ---------- | -------- | ---------- | -------------------------------------------------------- |
| R-008      | 003-AC1  | T1, T7     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-008      | 003-AC2  | T2, T7     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-008      | 003-AC3  | T3, T7     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-008      | 003-AC4  | T3, T7     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-008      | 003-AC5  | T1, T2, T3 | `apps/backend/test/access.test.ts`                       |
| R-009      | 003-AC6  | T4, T7     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-009      | 003-AC7  | T4, T7     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-010      | 003-AC8  | T6, И2     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-010      | 003-AC9  | T6, И2     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-011      | 003-AC10 | T5, И2     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-011      | 003-AC11 | T5, И2     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-008      | 003-AC12 | T3, T7     | `apps/backend/test/access.test.ts`, `e2e/access.spec.ts` |
| R-051      | 003-AC13 | T9         | `apps/backend/test/access.test.ts`                       |
| R-051      | 003-AC14 | T10        | `apps/backend/test/access.test.ts`                       |
| R-051      | 003-AC15 | T11        | `e2e/access.spec.ts`                                     |

## 004 · Поиск пользователей · Abdullo

[Спецификация](../changes/004-search/spec.md) · [План](../changes/004-search/plan.md)

| Требование | Критерий | Задачи | Проверка                                                                  |
| ---------- | -------- | ------ | ------------------------------------------------------------------------- |
| R-012      | 004-AC1  | T1, T5 | `apps/backend/test/search.test.ts`, `e2e/search.spec.ts`                  |
| R-012      | 004-AC2  | T1, T5 | `apps/backend/test/search.test.ts`, `e2e/search.spec.ts`                  |
| R-012      | 004-AC3  | T2, T5 | `apps/frontend/src/features/search/search.test.tsx`, `e2e/search.spec.ts` |
| R-013      | 004-AC4  | T3, T5 | `apps/backend/test/search.test.ts`, `e2e/search.spec.ts`                  |
| R-013      | 004-AC5  | T4, T5 | `apps/backend/test/search.test.ts`, `e2e/search.spec.ts`                  |
| R-013      | 004-AC6  | T4, T5 | `apps/backend/test/search.test.ts`, `e2e/search.spec.ts`                  |
| R-013      | 004-AC7  | T3     | `apps/backend/test/search.test.ts`                                        |

## 005 · Локальный запуск и онлайн-демонстрация · Abdullo

[Спецификация](../changes/005-delivery/spec.md) · [План](../changes/005-delivery/plan.md)

| Требование | Критерий | Задачи | Проверка                 |
| ---------- | -------- | ------ | ------------------------ |
| R-014      | 005-AC1  | T3     | `docs/demo-checklist.md` |
| R-014      | 005-AC2  | T4     | `e2e/delivery.spec.ts`   |
| R-015      | 005-AC3  | T5     | `docs/demo-checklist.md` |
| R-015      | 005-AC4  | T6     | `docs/demo-checklist.md` |
| R-016      | 005-AC5  | T1, T2 | `docs/demo-checklist.md` |
| R-016      | 005-AC6  | T1     | `docs/demo-checklist.md` |
| R-017      | 005-AC7  | T7     | `e2e/load.spec.ts`       |
| R-017      | 005-AC8  | T7, T8 | `e2e/load.spec.ts`       |

## 006 · Посты, карусели и архив · Murod

[Спецификация](../changes/006-posts/spec.md) · [План](../changes/006-posts/plan.md)

| Требование | Критерий | Задачи | Проверка                                               |
| ---------- | -------- | ------ | ------------------------------------------------------ |
| R-018      | 006-AC1  | T1, T3 | `apps/backend/test/posts.test.ts`, `e2e/posts.spec.ts` |
| R-018      | 006-AC2  | T1, T3 | `apps/backend/test/posts.test.ts`, `e2e/posts.spec.ts` |
| R-018      | 006-AC3  | T2     | `apps/backend/test/posts.test.ts`                      |
| R-018      | 006-AC4  | T2, T3 | `apps/backend/test/posts.test.ts`, `e2e/posts.spec.ts` |
| R-019      | 006-AC5  | T4, T8 | `apps/backend/test/posts.test.ts`, `e2e/posts.spec.ts` |
| R-019      | 006-AC6  | T5, T8 | `apps/backend/test/posts.test.ts`, `e2e/posts.spec.ts` |
| R-019      | 006-AC7  | T4     | `apps/backend/test/posts.test.ts`                      |
| R-019      | 006-AC8  | T4     | `apps/backend/test/posts.test.ts`                      |
| R-020      | 006-AC9  | T6, T8 | `apps/backend/test/posts.test.ts`, `e2e/posts.spec.ts` |
| R-020      | 006-AC10 | T6, T8 | `apps/backend/test/posts.test.ts`, `e2e/posts.spec.ts` |
| R-020      | 006-AC11 | T7, T8 | `apps/backend/test/posts.test.ts`, `e2e/posts.spec.ts` |
| R-052      | 006-AC12 | T9     | `e2e/posts.spec.ts`                                    |
| R-052      | 006-AC13 | T10    | `e2e/posts.spec.ts`                                    |

## 007 · Лента, лайки и обсуждения · Murod

[Спецификация](../changes/007-feed/spec.md) · [План](../changes/007-feed/plan.md)

| Требование | Критерий | Задачи | Проверка                                             |
| ---------- | -------- | ------ | ---------------------------------------------------- |
| R-021      | 007-AC1  | T1, T3 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-021      | 007-AC2  | T1, T3 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-021      | 007-AC3  | T2, T3 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-022      | 007-AC4  | T4, T9 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-022      | 007-AC5  | T4, T9 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-023      | 007-AC6  | T5, T9 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-023      | 007-AC7  | T6, T9 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-023      | 007-AC8  | T6     | `apps/backend/test/feed.test.ts`                     |
| R-024      | 007-AC9  | T7, T9 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-024      | 007-AC10 | T7, T9 | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-022      | 007-AC11 | T8     | `apps/backend/test/feed.test.ts`                     |
| R-023      | 007-AC12 | T8     | `apps/backend/test/feed.test.ts`                     |
| R-053      | 007-AC13 | T10    | `apps/backend/test/feed.test.ts`, `e2e/feed.spec.ts` |
| R-054      | 007-AC14 | T11    | `e2e/feed.spec.ts`                                   |
| R-054      | 007-AC15 | T12    | `apps/backend/test/feed.test.ts`                     |

## 008 · Explore и личные закладки · Murod

[Спецификация](../changes/008-explore/spec.md) · [План](../changes/008-explore/plan.md)

| Требование | Критерий | Задачи | Проверка                                                   |
| ---------- | -------- | ------ | ---------------------------------------------------------- |
| R-025      | 008-AC1  | T1, T6 | `apps/backend/test/explore.test.ts`, `e2e/explore.spec.ts` |
| R-025      | 008-AC2  | T1     | `apps/backend/test/explore.test.ts`                        |
| R-026      | 008-AC3  | T2, T6 | `apps/backend/test/explore.test.ts`, `e2e/explore.spec.ts` |
| R-026      | 008-AC4  | T2     | `apps/backend/test/explore.test.ts`                        |
| R-026      | 008-AC5  | T3, T6 | `apps/backend/test/explore.test.ts`, `e2e/explore.spec.ts` |
| R-027      | 008-AC6  | T4, T7 | `apps/backend/test/explore.test.ts`, `e2e/explore.spec.ts` |
| R-027      | 008-AC7  | T4, T7 | `apps/backend/test/explore.test.ts`, `e2e/explore.spec.ts` |
| R-027      | 008-AC8  | T5     | `apps/backend/test/explore.test.ts`                        |
| R-027      | 008-AC9  | T5, T7 | `apps/backend/test/explore.test.ts`, `e2e/explore.spec.ts` |
| R-027      | 008-AC10 | T5     | `apps/backend/test/explore.test.ts`                        |

## 009 · Stories и Reels · Murod

[Спецификация](../changes/009-stories-reels/spec.md) · [План](../changes/009-stories-reels/plan.md)

| Требование | Критерий | Задачи | Проверка                                                               |
| ---------- | -------- | ------ | ---------------------------------------------------------------------- |
| R-028      | 009-AC1  | T2, T6 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-028      | 009-AC2  | T2     | `apps/backend/test/stories-reels.test.ts`                              |
| R-028      | 009-AC3  | T4, T6 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-028      | 009-AC4  | T5     | `apps/backend/test/stories-reels.test.ts`                              |
| R-028      | 009-AC5  | T5, T7 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-029      | 009-AC6  | T3, T7 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-029      | 009-AC7  | T3, T7 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-029      | 009-AC8  | T3, T7 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-030      | 009-AC9  | T1, T6 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-030      | 009-AC10 | T1, T6 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-029      | 009-AC11 | T4, T7 | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-055      | 009-AC12 | T8     | `apps/backend/test/stories-reels.test.ts`, `e2e/stories-reels.spec.ts` |
| R-055      | 009-AC13 | T9     | `e2e/stories-reels.spec.ts`                                            |
| R-055      | 009-AC14 | T10    | `apps/backend/test/stories-reels.test.ts`                              |

## 010 · Демонстрационные данные · Murod

[Спецификация](../changes/010-seed/spec.md) · [План](../changes/010-seed/plan.md)

| Требование | Критерий | Задачи     | Проверка                         |
| ---------- | -------- | ---------- | -------------------------------- |
| R-031      | 010-AC1  | T1, T3, T4 | `apps/backend/test/seed.test.ts` |
| R-031      | 010-AC2  | T5         | `apps/backend/test/seed.test.ts` |
| R-031      | 010-AC3  | T2         | `apps/backend/test/seed.test.ts` |
| R-032      | 010-AC4  | T1         | `apps/backend/test/seed.test.ts` |
| R-032      | 010-AC5  | T6         | `apps/backend/test/seed.test.ts` |

## 011 · Личные диалоги · Daler

[Спецификация](../changes/011-direct/spec.md) · [План](../changes/011-direct/plan.md)

| Требование | Критерий | Задачи | Проверка                                                 |
| ---------- | -------- | ------ | -------------------------------------------------------- |
| R-033      | 011-AC1  | T1, T5 | `apps/backend/test/direct.test.ts`, `e2e/direct.spec.ts` |
| R-033      | 011-AC2  | T1     | `apps/backend/test/direct.test.ts`                       |
| R-033      | 011-AC3  | T3     | `apps/backend/test/direct.test.ts`                       |
| R-034      | 011-AC4  | T2     | `apps/backend/test/direct.test.ts`                       |
| R-034      | 011-AC5  | T2     | `apps/backend/test/direct.test.ts`                       |
| R-034      | 011-AC6  | T2     | `apps/backend/test/direct.test.ts`                       |
| R-035      | 011-AC7  | T4, T5 | `apps/backend/test/direct.test.ts`, `e2e/direct.spec.ts` |
| R-035      | 011-AC8  | T4, T5 | `apps/backend/test/direct.test.ts`, `e2e/direct.spec.ts` |
| R-035      | 011-AC9  | T4, T5 | `apps/backend/test/direct.test.ts`, `e2e/direct.spec.ts` |
| R-036      | 011-AC10 | T6     | `e2e/direct.spec.ts`                                     |
| R-036      | 011-AC11 | T7     | `e2e/direct.spec.ts`                                     |
| R-037      | 011-AC12 | T8     | `e2e/direct.spec.ts`                                     |
| R-037      | 011-AC13 | T9     | `e2e/direct.spec.ts`                                     |
| R-037      | 011-AC14 | T9     | `e2e/direct.spec.ts`                                     |
| R-056      | 011-AC15 | T10    | `apps/backend/test/direct.test.ts`, `e2e/direct.spec.ts` |
| R-056      | 011-AC16 | T11    | `e2e/direct.spec.ts`                                     |
| R-056      | 011-AC17 | T12    | `e2e/direct.spec.ts`                                     |

## 012 · Уведомления и доставка событий · Daler

[Спецификация](../changes/012-notifications/spec.md) · [План](../changes/012-notifications/plan.md)

| Требование | Критерий | Задачи | Проверка                                                          |
| ---------- | -------- | ------ | ----------------------------------------------------------------- |
| R-038      | 012-AC1  | T1     | `apps/backend/test/notifications.test.ts`                         |
| R-038      | 012-AC2  | T1     | `apps/backend/test/notifications.test.ts`                         |
| R-038      | 012-AC3  | T2     | `apps/backend/test/notifications.test.ts`                         |
| R-038      | 012-AC4  | T2     | `apps/backend/test/notifications.test.ts`                         |
| R-039      | 012-AC5  | T4     | `e2e/notifications.spec.ts`                                       |
| R-039      | 012-AC6  | T3     | `apps/backend/test/notifications.test.ts`                         |
| R-040      | 012-AC7  | T5     | `e2e/notifications.spec.ts`                                       |
| R-040      | 012-AC8  | T6     | `e2e/notifications.spec.ts`                                       |
| R-039      | 012-AC9  | T4     | `e2e/notifications.spec.ts`                                       |
| R-057      | 012-AC10 | T7     | `apps/frontend/src/features/notifications/notifications.test.tsx` |

## 013 · Загрузка и выдача медиа · Daler

[Спецификация](../changes/013-media/spec.md) · [План](../changes/013-media/plan.md)

| Требование | Критерий | Задачи | Проверка                                               |
| ---------- | -------- | ------ | ------------------------------------------------------ |
| R-041      | 013-AC1  | T1     | `apps/backend/test/media.test.ts`                      |
| R-041      | 013-AC2  | T1     | `apps/backend/test/media.test.ts`                      |
| R-041      | 013-AC3  | T2     | `apps/backend/test/media.test.ts`                      |
| R-041      | 013-AC4  | T2     | `apps/backend/test/media.test.ts`                      |
| R-041      | 013-AC5  | T4     | `apps/backend/test/media.test.ts`                      |
| R-042      | 013-AC6  | T3, T7 | `apps/backend/test/media.test.ts`, `e2e/media.spec.ts` |
| R-042      | 013-AC7  | T4, T7 | `apps/backend/test/media.test.ts`, `e2e/media.spec.ts` |
| R-043      | 013-AC8  | T7     | `e2e/media.spec.ts`                                    |
| R-043      | 013-AC9  | T6     | `apps/backend/test/media.test.ts`                      |
| R-043      | 013-AC10 | T5     | `apps/backend/test/media.test.ts`                      |

## 014 · Навигация и визуальная приёмка · Abdullo

[Спецификация](../changes/014-interface/spec.md) · [План](../changes/014-interface/plan.md)

| Требование | Критерий | Задачи | Проверка                |
| ---------- | -------- | ------ | ----------------------- |
| R-044      | 014-AC1  | T1     | `e2e/interface.spec.ts` |
| R-044      | 014-AC2  | T6     | `e2e/interface.spec.ts` |
| R-044      | 014-AC3  | T1, T6 | `e2e/interface.spec.ts` |
| R-045      | 014-AC4  | T5     | `e2e/interface.spec.ts` |
| R-045      | 014-AC5  | T4     | `e2e/interface.spec.ts` |
| R-046      | 014-AC6  | T2     | `e2e/interface.spec.ts` |
| R-046      | 014-AC7  | T3     | `e2e/interface.spec.ts` |
| R-058      | 014-AC8  | T7     | `e2e/interface.spec.ts` |
| R-058      | 014-AC9  | T8     | `e2e/interface.spec.ts` |

## 015 · Язык и оформление · Daler

[Спецификация](../changes/015-preferences/spec.md) · [План](../changes/015-preferences/plan.md)

| Требование | Критерий | Задачи | Проверка                                                      |
| ---------- | -------- | ------ | ------------------------------------------------------------- |
| R-047      | 015-AC1  | T1     | `apps/frontend/src/features/preferences/preferences.test.tsx` |
| R-047      | 015-AC2  | T1     | `apps/frontend/src/features/preferences/preferences.test.tsx` |
| R-047      | 015-AC3  | T2     | `e2e/preferences.spec.ts`                                     |
| R-047      | 015-AC4  | T3     | `e2e/preferences.spec.ts`                                     |
| R-048      | 015-AC5  | T4     | `e2e/preferences.spec.ts`                                     |
| R-048      | 015-AC6  | T5     | `e2e/preferences.spec.ts`                                     |
| R-048      | 015-AC7  | T6     | `e2e/preferences.spec.ts`                                     |
