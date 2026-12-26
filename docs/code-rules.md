# Правила кода · Instagram

Этот файл лежит в репозитории как `docs/code-rules.md`. **Прочти его целиком до первой строки кода, дизайна или ревью.** Он один для Abdullo, Murod, Daler и для любого ИИ-помощника. Основа — личные правила `shef-frontend-coding`, приспособленные к этому проекту: Next.js, Express, Prisma, Tailwind, shadcn/ui.

## 0. Главное

1. Пиши так, как показано здесь. На одну задачу есть один способ.
2. Не добавляй свой метод, хук, обёртку или библиотеку, если задачу можно решить способами из этого файла. Без нового не обойтись — добавь и объясни причину в commit.
3. Код читается сверху вниз без разгадывания. Простая логика лучше умной.
4. Делай ровно то, что в задаче. Лишний текст, секции, анимации и функции не добавляй.
5. Каждая строка должна быть понятна автору на защите. Не можешь объяснить — перепиши проще.
6. Правило здесь спорит с ТЗ или `spec.md` — верно ТЗ. Скажи о споре человеку.
7. Во всём интерфейсе проекта Abdullo, Murod и Daler используют shadcn/ui на Radix. Это касается каждой страницы, каждого состояния и каждого элемента управления. Примеры в разделе 4 не ограничивают список компонентов.

### Что отличается от исходного файла shef

| В исходном файле                 | В этом проекте                                             | Почему                             |
| -------------------------------- | ---------------------------------------------------------- | ---------------------------------- |
| Двойные кавычки                  | Одинарные, без `;`, ширина 100                             | Так настроен Prettier проекта      |
| Server Actions                   | Запросы к Express через `/api`                             | Так решено в ADR 001               |
| `src/server/*.server.actions.ts` | `<функция>.server.ts` и `<функция>.api.ts` в папке функции | Чтение и запись идут через Express |
| `refresh()` из `next/cache`      | `router.refresh()`                                         | Нет Server Actions                 |
| Компоненты в общей папке         | `src/features/<функция>/`                                  | Так записано в планах              |

Остальное взято без изменений: имена, состояния, формы, диалоги, `map`, хуки и список запретов.

---

## 1. Структура

```text
apps/frontend/src/
  app/<адрес>/page.tsx            страница: export default, только собирает экран
  components/ui/                  shadcn/ui, руками не переписывать
  features/<функция>/
    FeedScreen.tsx                экран: загружает данные и показывает состояния
    FeedList.tsx                  часть экрана
    PostCard.tsx                  один элемент списка
    DialogEditCaption.tsx         окно
    feed.server.ts                чтение для страницы (сервер Next.js)
    feed.api.ts                   запросы из браузера
    feed.test.tsx                 тесты
  lib/                            api.ts, server-api.ts, error-messages.ts, utils.ts
  store/                          useCountersZustand.ts
apps/backend/src/
  app.ts                          порядок подключения
  lib/                            prisma.ts, require-user.ts, send-error.ts
  modules/<функция>/
    feed.router.ts                адрес, проверка входа, ответ
    feed.service.ts               правила, права, база
packages/shared/src/<функция>.ts  только типы
```

Путь данных всегда один:

```text
page → Screen → *.server.ts ─┐
                             ├→ /api → router → service → Prisma → PostgreSQL
кнопка/форма → *.api.ts ─────┘
```

Новый слой не добавляй. `components/ui` создаёт CLI shadcn. Общее для двух функций клади в `components/`, если им реально пользуются обе.

---

## 2. Какой способ когда

| Задача                              | Способ                                             |
| ----------------------------------- | -------------------------------------------------- |
| Показать данные на странице         | `async` Screen, `await getX()` из `*.server.ts`    |
| Кнопка с загрузкой или ошибкой      | Клиентский компонент, `handleX`, `saving`, `error` |
| Загрузка только одной строки списка | `pendingId` вместо `saving`                        |
| Форма                               | `react-hook-form` и `onSubmit`                     |
| Только «обязательно»                | `register('name', { required: '…' })`              |
| Email, длина, несколько проверок    | Схема `zod` и `zodResolver`                        |
| Открыть, закрыть, выбрать           | `useState`                                         |
| Фильтр, вкладка, поиск в адресе     | `searchParams`                                     |
| Счётчики сразу в нескольких местах  | Zustand                                            |
| Текущий пользователь на клиенте     | Context и хук `useAuth`                            |
| Сеанс                               | Cookie `HttpOnly`, ставит Express                  |
| Язык                                | Cookie                                             |
| Тема                                | `next-themes`: светлая, тёмная, системная          |
| Таймер, клавиатура, Socket.IO       | `useEffect` с очисткой                             |
| Короткое сообщение об успехе        | `toast.success('Сохранено')` из `sonner`           |
| Опасное действие                    | `AlertDialog` с подтверждением                     |
| Ошибка страницы                     | `error.tsx`                                        |
| Нет записи                          | `notFound()`                                       |
| Гость на закрытой странице          | `redirect('/login')` на сервере                    |

`redirect()` и `notFound()` вызывай вне `try`: они работают через исключение.

### Имена

| Что                               | Как                                                           |
| --------------------------------- | ------------------------------------------------------------- |
| Компонент и его файл              | `PostCard.tsx`, `DialogEditCaption.tsx`                       |
| Файлы без компонента              | `feed.api.ts`, `nav-items.ts`                                 |
| Компонент                         | `export default function PostCard()`                          |
| Свойства                          | `interface PostCardProps`                                     |
| Состояние                         | `open`, `saving`, `error`                                     |
| Обработчик                        | стрелка `const handleDelete = async () => {}`                 |
| Отправка формы                    | `onSubmit`                                                    |
| Функция в свойствах               | `onClose`, `onSelect`                                         |
| Чтение                            | `getFeed`, `getPostById`                                      |
| Запись                            | `createPost`, `updateCaption`, `deletePost`, `togglePostLike` |
| Элемент в `map`, `filter`, `find` | `el`, внутри вложенного списка `item`                         |
| Zustand                           | `use` + имя + `Zustand`                                       |

Функции вне компонента — обычные `function`. Общие типы — `type` в `packages/shared/src`.

Внутри функции проекта сохраняй принятые имена и типы. Располагай код компонента по порядку — свойства, состояние, вычисляемые значения, обработчики, JSX. Выноси повторяющийся блок, если это упрощает чтение. Не добавляй слой между обработчиком и готовым запросом.

### Повседневная логика

| Нужно             | Пиши                                                 |
| ----------------- | ---------------------------------------------------- |
| Изменить каждый   | `map`                                                |
| Оставить часть    | `filter`                                             |
| Найти один        | `find`                                               |
| Проверить наличие | `find(...) !== undefined`                            |
| Добавить в массив | `[...items, post]`                                   |
| Изменить один     | `items.map((el) => (el.id === post.id ? post : el))` |
| Удалить один      | `items.filter((el) => el.id !== id)`                 |
| Поиск по тексту   | `el.name.toLowerCase().includes(text.toLowerCase())` |
| Сумма             | `let total = 0` и `for (const el of data)`           |
| Уникальные        | `[...new Set(data.map((el) => el.type))]`            |
| Первые N          | `slice(0, count)`                                    |
| Пустое значение   | `value ?? ''`, `item?.title`                         |
| Показать или нет  | `{error && <p>{error}</p>}`                          |
| Одно из двух      | `{saved ? 'Сохранено' : 'Сохранить'}`                |
| Выйти раньше      | `if (!user) return null` в начале                    |

- `key` — всегда настоящий `id`, не номер в массиве.
- Для чисел пиши `count > 0 && …`: `0 && …` выведет на экран ноль.
- Отфильтрованный список считай в теле компонента, не в `useState` и не в `useEffect`.
- Один `?:` можно. Больше вариантов — отдельные `if` до `return`.
- Длинному условию дай имя: `const isOwner = post.author.id === user.id`.
- Обновляй объекты и массивы без мутаций. Выбирай запись по её ID с исходным типом. Значения `0`, `false` и `null` различай по контракту API.
- В `handleX` или `onSubmit` передавай в готовую функцию из `*.api.ts` только поля запроса. На время `await` блокируй повторное действие. В списке блокируй только текущую запись.
- При ошибке показывай текст из `errorMessages`, сохраняй введённые данные. После подтверждения сервером обновляй состояние или вызывай `router.refresh()`. Сбрасывай форму только после успеха или явного отказа пользователя.
- `useEffect` оставь для внешних событий, таймеров и подписок. При смене запроса игнорируй устаревший ответ. При размонтировании снимай обработчики.

### Не использовать без необходимости

`useMemo`, `useCallback`, `memo`, `useReducer`, `useTransition`, `useActionState`, `useFormStatus`, `useOptimistic`, `reduce`, `flatMap`, `forEach`, `findIndex`, `switch`, `Promise.all`, `class`, `enum` в TypeScript, `any`, вложенный `?:`, общие generic-помощники, `console.log`.

`useRef` — только для элемента DOM, таймера или записи голоса. `enum` в `schema.prisma` разрешён: это тип базы.

---

## 3. Готовые образцы: frontend

Образцы проверены в копии этого проекта: ESLint, TypeScript, сборка и тесты прошли. Копируй форму и меняй имена. Тексты на русском стоят прямо в коде для простоты. После 015 бери их из словарей RU и EN.

### Страница и экран

```tsx
// app/<адрес>/page.tsx
import FeedScreen from '@/features/feed/FeedScreen'

export default function FeedPage() {
  return (
    <main>
      <FeedScreen />
    </main>
  )
}
```

```tsx
// features/feed/FeedScreen.tsx
import FeedList from './FeedList'
import { getFeed } from './feed.server'

export default async function FeedScreen() {
  const feed = await getFeed()

  if (!feed)
    return (
      <p role="alert" className="text-sm text-destructive">
        Не удалось загрузить ленту.
      </p>
    )
  if (feed.items.length === 0) return <p>Пока нет публикаций.</p>

  return <FeedList initialItems={feed.items} initialCursor={feed.nextCursor} />
}
```

Три состояния обязательны: не загрузилось, пусто, готово. Загрузку показывает `loading.tsx` или `Suspense` со `Skeleton`.

### Запросы

```ts
// lib/api.ts — браузер
import axios from 'axios'
import type { ErrorCode, ErrorResponse } from '@instagram/shared'

export const api = axios.create({ baseURL: '/api' })

export function getErrorCode(error: unknown): ErrorCode {
  if (axios.isAxiosError<ErrorResponse>(error)) return error.response?.data?.code ?? 'SERVER_ERROR'
  return 'SERVER_ERROR'
}
```

```ts
// lib/server-api.ts — страница на сервере
import axios from 'axios'
import { cookies } from 'next/headers'

export async function getServerApi() {
  const cookieStore = await cookies()
  return axios.create({
    baseURL: `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/api`,
    headers: { Cookie: cookieStore.toString() },
  })
}
```

```ts
// features/feed/feed.server.ts
import type { FeedPage } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getFeed() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<FeedPage>('/feed')
    return data
  } catch {
    return null
  }
}
```

```ts
// features/feed/feed.api.ts
import type { ErrorCode, FeedPage } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function getFeedPage(cursor: string) {
  try {
    const { data } = await api.get<FeedPage>('/feed', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

export async function togglePostLike(
  postId: string,
  liked: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (liked) await api.delete(`/posts/${postId}/like`)
    else await api.put(`/posts/${postId}/like`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function updateCaption(
  postId: string,
  caption: string,
): Promise<ErrorCode | undefined> {
  try {
    await api.patch(`/posts/${postId}`, { caption })
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deletePost(postId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/posts/${postId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}
```

- Чтение списка возвращает данные или `null`.
- Запись возвращает код ошибки. Успех ничего не возвращает.
- Для одной записи `null` означает только ответ 404, тогда вызывай `notFound()`. Другую ошибку пробрось в `error.tsx`. Сбой сервера не выдавай за «не найдено».

### Список: `map`, догрузка, ошибка

```tsx
// features/feed/FeedList.tsx
'use client'

import { useState } from 'react'
import type { FeedPost } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import PostCard from './PostCard'
import { getFeedPage } from './feed.api'

interface FeedListProps {
  initialItems: FeedPost[]
  initialCursor: string | null
}

export default function FeedList({ initialItems, initialCursor }: FeedListProps) {
  const [items, setItems] = useState(initialItems)
  const [cursor, setCursor] = useState(initialCursor)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleLoadMore = async () => {
    if (!cursor) return
    setSaving(true)
    const page = await getFeedPage(cursor)
    setSaving(false)
    if (!page) return setError('Не удалось загрузить. Повторите.')

    setError('')
    setItems((prev) => [
      ...prev,
      ...page.items.filter((el) => prev.find((item) => item.id === el.id) === undefined),
    ])
    setCursor(page.nextCursor)
  }

  return (
    <section className="mx-auto flex w-full max-w-[470px] flex-col gap-4">
      {items.map((el) => (
        <PostCard key={el.id} post={el} />
      ))}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {cursor && (
        <Button type="button" variant="ghost" disabled={saving} onClick={handleLoadMore}>
          Показать ещё
        </Button>
      )}
    </section>
  )
}
```

Автоматическую догрузку при прокрутке делай через `IntersectionObserver` в `useEffect` с `disconnect()`. Он вызывает ту же `handleLoadMore`. Кнопку оставь для клавиатуры и ошибки.

### Карточка

```tsx
// features/feed/PostCard.tsx
import Link from 'next/link'
import type { FeedPost } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import LikeButton from './LikeButton'

interface PostCardProps {
  post: FeedPost
}

export default function PostCard({ post }: PostCardProps) {
  return (
    <article className="border-b pb-4 md:rounded-lg md:border">
      {/* Шапка: автор */}
      <header className="flex items-center gap-3 p-3">
        <Avatar>
          {post.author.avatarId && (
            <AvatarImage src={`/api/media/${post.author.avatarId}`} alt="" />
          )}
          <AvatarFallback>{post.author.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <Link href={`/profile/${post.author.username}`} className="text-sm font-semibold">
          {post.author.username}
        </Link>
      </header>

      {/* Действия */}
      <div className="px-3">
        <LikeButton postId={post.id} initialLiked={post.liked} initialCount={post.likeCount} />
      </div>

      {/* Описание */}
      {post.caption && <p className="px-3 pt-2 text-sm break-words">{post.caption}</p>}
    </article>
  )
}
```

Каждая часть карточки или страницы подписана коротким комментарием: `{/* Шапка */}`, `{/* Действия */}`. Порядок частей в коде такой же, как на экране.

### Кнопка с загрузкой и ошибкой

```tsx
// features/feed/LikeButton.tsx
'use client'

import { useState } from 'react'
import { Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import { togglePostLike } from './feed.api'

interface LikeButtonProps {
  postId: string
  initialLiked: boolean
  initialCount: number | null
}

export default function LikeButton({ postId, initialLiked, initialCount }: LikeButtonProps) {
  const [liked, setLiked] = useState(initialLiked)
  const [count, setCount] = useState(initialCount)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleLike = async () => {
    setSaving(true)
    const code = await togglePostLike(postId, liked)
    setSaving(false)
    if (code) return setError(errorMessages[code])

    setError('')
    setLiked(!liked)
    if (count !== null) setCount(liked ? count - 1 : count + 1)
  }

  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 md:size-9"
        aria-label="Нравится"
        aria-pressed={liked}
        disabled={saving}
        onClick={handleLike}
      >
        <Heart className={cn('size-6', liked && 'fill-like text-like')} />
      </Button>
      {count !== null && <p className="text-sm font-semibold">Нравится: {count}</p>}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
```

### Окно с формой

```tsx
// features/feed/DialogEditCaption.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { errorMessages } from '@/lib/error-messages'
import { updateCaption } from './feed.api'

const schema = z.object({
  caption: z.string().trim().max(2200, 'Не больше 2200 символов'),
})

type CaptionInput = z.infer<typeof schema>

interface DialogEditCaptionProps {
  postId: string
  caption: string
}

export default function DialogEditCaption({ postId, caption }: DialogEditCaptionProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CaptionInput>({ resolver: zodResolver(schema), defaultValues: { caption } })

  const onSubmit = async (data: CaptionInput) => {
    const code = await updateCaption(postId, data.caption)
    if (code) return setError(errorMessages[code])

    setError('')
    setOpen(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost">Редактировать</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Редактировать описание</DialogTitle>
          <DialogDescription>Фото и видео изменить нельзя.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
          <Label htmlFor="caption">Описание</Label>
          <Textarea
            id="caption"
            aria-invalid={errors.caption !== undefined}
            {...register('caption')}
          />
          {errors.caption && (
            <p role="alert" className="text-sm text-destructive">
              {errors.caption.message}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={isSubmitting}>
            Сохранить
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
```

- Окно закрывается и сообщает об успехе только после ответа сервера.
- При ошибке текст остаётся в форме.
- Создание и редактирование могут делить одну форму: передай `item?` и `defaultValues`.
- Файлы собирай в `FormData` через `for (const file of files)`.

### Окно подтверждения

```tsx
// features/feed/DialogDeletePost.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { errorMessages } from '@/lib/error-messages'
import { deletePost } from './feed.api'

interface DialogDeletePostProps {
  postId: string
}

export default function DialogDeletePost({ postId }: DialogDeletePostProps) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    setSaving(true)
    const code = await deletePost(postId)
    setSaving(false)
    if (code) return setError(errorMessages[code])

    setOpen(false)
    router.push('/')
    router.refresh()
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost">Удалить</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Удалить публикацию?</AlertDialogTitle>
          <AlertDialogDescription>Вернуть её будет нельзя.</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Отмена</AlertDialogCancel>
          <Button type="button" variant="destructive" disabled={saving} onClick={handleDelete}>
            Удалить
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```

Не ставь сюда `AlertDialogAction`: он закроет окно до ответа сервера, и ошибка потеряется.

### Поиск с задержкой

```tsx
// features/search/SearchBox.tsx
'use client'

import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'

type FoundUser = { id: string; username: string }

export default function SearchBox() {
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<FoundUser[]>([])
  const [error, setError] = useState('')
  const text = query.trim()

  useEffect(() => {
    if (!text) return

    let active = true
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get<FoundUser[]>('/search/users', { params: { q: text } })
        if (!active) return
        setUsers(data)
        setError('')
      } catch {
        if (active) setError('Поиск не удался. Повторите.')
      }
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [text])

  return (
    <div>
      <Input aria-label="Поиск" value={query} onChange={(event) => setQuery(event.target.value)} />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {text && users.map((el) => <p key={el.id}>{el.username}</p>)}
    </div>
  )
}
```

`clearTimeout` отменяет ещё не отправленный запрос. `active` не даёт старому ответу заменить новый.

### Общие счётчики

```ts
// store/useCountersZustand.ts
import { create } from 'zustand'

interface CountersZustand {
  notifications: number
  chats: number
  setNotifications: (count: number) => void
  setChats: (count: number) => void
}

export const useCountersZustand = create<CountersZustand>((set) => ({
  notifications: 0,
  chats: 0,
  setNotifications: (count) => set({ notifications: count }),
  setChats: (count) => set({ chats: count }),
}))
```

Zustand нужен только здесь и там, где одно состояние видят несколько далёких частей. Посты, профиль и переписку в него не клади: их хранит сервер. После перезагрузки store пуст, поэтому счётчики сначала читай с сервера.

---

## 4. Дизайн: shadcn/ui, иконки, Tailwind

### Как собирать любой экран

1. Открой страницу в `docs/pages.md` и снимки из плана функции. Сверь состав элементов, текст, размеры, отступы и поведение на телефоне и компьютере. Без нужного образца сообщи, какого состояния не хватает. Не добавляй вымышленные данные, подписи, изображения и эффекты.
2. Для каждого элемента интерфейса найди компонент в `apps/frontend/src/components/ui/`. Проверь его экспорт и свойства. Правило действует и для элементов, которых нет в таблице ниже. Например, для выбора из списка используй `Select`, для карточки — `Card`, для таблицы — `Table`.
3. Если компонента нет в проекте, проверь каталог shadcn/ui. По [карте владения](ownership.md) общие компоненты добавляет Abdullo через CLI. Murod и Daler указывают ему нужный компонент и экран. Не копируй реализацию в папку функции и не переписывай файлы CLI ради стилей одного экрана.
4. Составные элементы собирай в `features/<функция>/` из компонентов shadcn/ui. Если у shadcn/ui нет готового аналога, сначала проверь, можно ли собрать его из имеющихся частей. Для нового способа согласуй решение по разделу 0. Для карусели остаётся принятый ниже вариант с CSS Scroll Snap.
5. Оставляй семантическую разметку для структуры, текста и медиа — `main`, `section`, `article`, `form`, заголовки, `img`, `video`. Не заменяй ими элементы управления. Не делай кнопку из `div`, меню из набора `span` или аватар из круглого блока. Для перехода в виде кнопки используй `Button asChild` с `Link` внутри.
6. Вид настраивай классами Tailwind в `className` и свойствами компонента. Сохраняй фокус, доступное имя, управление клавиатурой и закрытие окна. Обработчики, валидация и запросы остаются в коде функции по разделам 2 и 3.

### Установка

Выполняет Abdullo один раз на этапе B, до страниц. Команды запускай из `apps/frontend`.

1. Создай `next.config.ts`. Без него CLI не узнаёт Next.js. В нём же прокси к Express:

```ts
import type { NextConfig } from 'next'

const apiUrl = process.env.API_URL ?? 'http://127.0.0.1:4000'

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }]
  },
}

export default nextConfig
```

2. В `tsconfig.json` добавь `"paths": { "@/*": ["./src/*"] }`.
3. Создай `vitest.config.mts`, иначе тесты не поймут `@/`:

```ts
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})
```

4. Запусти:

```sh
npx shadcn@latest init -b radix -p nova -y --no-monorepo
npx shadcn@latest add button input label textarea dialog alert-dialog dropdown-menu avatar skeleton tabs badge switch radio-group sheet scroll-area tooltip progress sonner -y
```

5. После `init` исправь две вещи. Удали из `layout.tsx` шрифт Geist: в этой настройке он без кириллицы. В `globals.css` замени `--font-sans: var(--font-sans)` на `--font-sans: -apple-system, 'Segoe UI', Roboto, sans-serif`.
6. Перенеси блоки `:root` и `.dark` в `features/preferences/theme.css`, подключи файл в `globals.css` после импортов shadcn.
7. Из корня установи остальное: `npm install -w apps/frontend axios react-hook-form zod @hookform/resolvers zustand` и `npm install -w apps/backend zod`.
8. Запусти `npm run format`, затем `npm run check`.

Повторный `init` спрашивает о перезаписи. Тогда добавь `-f --no-reinstall`. Компонент `carousel` не ставь: его код не проходит ESLint проекта. Карусель поста делай на CSS: `flex snap-x snap-mandatory overflow-x-auto`.

`API_URL` вшивается в прокси **во время сборки**. Задавай её и перед `npm run build`, и перед запуском. Для Playwright сервер работает на 4100, поэтому сборка для e2e нужна с `API_URL=http://127.0.0.1:4100`. Добавь это в CI и `docs/setup.md`.

### Цвета

```css
/* features/preferences/theme.css */
:root {
  --background: #ffffff;
  --foreground: #000000;
  --card: #ffffff;
  --card-foreground: #000000;
  --popover: #ffffff;
  --popover-foreground: #000000;
  --primary: #0095f6;
  --primary-foreground: #ffffff;
  --secondary: #efefef;
  --secondary-foreground: #000000;
  --muted: #fafafa;
  --muted-foreground: #737373;
  --accent: #f2f2f2;
  --accent-foreground: #000000;
  --destructive: #d3182d;
  --like: #ff3040;
  --border: #dbdbdb;
  --input: #dbdbdb;
  --ring: #0095f6;
  --radius: 0.5rem;
}

.dark {
  --background: #000000;
  --foreground: #f5f5f5;
  --card: #000000;
  --card-foreground: #f5f5f5;
  --popover: #262626;
  --popover-foreground: #f5f5f5;
  --primary: #0095f6;
  --primary-foreground: #ffffff;
  --secondary: #363636;
  --secondary-foreground: #f5f5f5;
  --muted: #121212;
  --muted-foreground: #a8a8a8;
  --accent: #1a1a1a;
  --accent-foreground: #f5f5f5;
  --destructive: #ff6b78;
  --like: #ff3040;
  --border: #262626;
  --input: #363636;
  --ring: #0095f6;
}
```

В `@theme inline` файла `globals.css` добавь `--color-like: var(--like);`.

В компонентах пиши только имена: `bg-background`, `text-foreground`, `text-muted-foreground`, `border`, `bg-primary`, `text-destructive`, `text-like`. Hex и `bg-white` не пиши, иначе сломается тёмная тема. Точный размер из образца писать можно: `max-w-[470px]`.

Белый текст на `#0095f6` имеет слабый контраст для мелкого шрифта. Поэтому на синей кнопке текст полужирный, не меньше 14 px. Если заказчик требует WCAG AA, спроси про более тёмный синий.

### Что из shadcn где

| Место                                            | Компонент                                                               |
| ------------------------------------------------ | ----------------------------------------------------------------------- |
| Любая кнопка                                     | `Button`: `default`, `secondary`, `ghost`, `destructive`, размер `icon` |
| Поля                                             | `Input`, `Textarea`, `Label`                                            |
| Создание, редактирование, подписчики, лайкнувшие | `Dialog`                                                                |
| Удаление, отписка, очистка, выход без сохранения | `AlertDialog`                                                           |
| Меню «…» и «Ещё»                                 | `DropdownMenu`                                                          |
| Комментарии и меню на телефоне                   | `Sheet` со стороной `bottom`                                            |
| Поиск и уведомления рядом с меню                 | `Sheet` со стороной `left`                                              |
| Аватар                                           | `Avatar` с `AvatarFallback`                                             |
| Загрузка экрана                                  | `Skeleton` по форме содержимого                                         |
| Загрузка файла                                   | `Progress`                                                              |
| Вкладки профиля и архива                         | `Tabs`                                                                  |
| Счётчик                                          | `Badge`                                                                 |
| Закрытый профиль, отключить комментарии          | `Switch`                                                                |
| Язык и тема                                      | `RadioGroup`                                                            |
| Подпись иконки в узком меню                      | `Tooltip`, в `layout.tsx` нужен `TooltipProvider`                       |
| Список чатов и сообщений                         | `ScrollArea`                                                            |

Для Radix используй `asChild`, чтобы не вкладывать одну кнопку в другую. У `Dialog` и `Sheet` всегда есть `Title`. Для аватара используй `AvatarImage` и `AvatarFallback`. У поля свяжи `Label` и `id`, при ошибке передай `aria-invalid`.

Выбирай компонент по поведению на снимке. Меню у кнопки «…» — `DropdownMenu`, нижняя панель — `Sheet`, окно в центре с затемнением — `Dialog`. Команда в меню — `DropdownMenuItem`, отдельный переключатель в настройках — `Switch`.

### Иконки: только `lucide-react`

| Действие         | Иконка         | Действие           | Иконка          |
| ---------------- | -------------- | ------------------ | --------------- |
| Главная          | `House`        | Лайк, уведомления  | `Heart`         |
| Поиск            | `Search`       | Комментарий        | `MessageCircle` |
| Интересное       | `Compass`      | Поделиться, Direct | `Send`          |
| Reels            | `Clapperboard` | Закладка           | `Bookmark`      |
| Создать          | `SquarePlus`   | Меню поста         | `Ellipsis`      |
| Профиль          | `UserRound`    | Меню «Ещё»         | `Menu`          |
| Настройки        | `Settings`     | Закрыть            | `X`             |
| Назад            | `ChevronLeft`  | Дальше             | `ChevronRight`  |
| Закрытый профиль | `Lock`         | Архив              | `Archive`       |
| Сетка постов     | `Grid3x3`      | Несколько файлов   | `Copy`          |
| Голос            | `Mic`          | Фото               | `Image`         |
| Эмодзи           | `Smile`        | Удалить            | `Trash2`        |
| Играть           | `Play`         | Пауза              | `Pause`         |
| Звук             | `Volume2`      | Без звука          | `VolumeX`       |
| Прочитано        | `CheckCheck`   | Изменить           | `Pencil`        |

- Размер `size-6` в меню и действиях, `size-4` рядом с текстом.
- Активная иконка залита: `fill-current`. Лайк: `fill-like text-like`.
- У кнопки только с иконкой всегда есть `aria-label`.
- Логотипа Instagram в lucide нет. Пиши слово `Instagram` текстом.

### Меню из одного списка

```tsx
// features/interface/Sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { navItems } from './nav-items'

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed inset-y-0 left-0 hidden w-18 border-r bg-background px-3 py-6 md:block min-[1264px]:w-61">
      <nav aria-label="Главное меню" className="flex flex-col gap-1">
        {navItems.map((el) => {
          const active = pathname === el.href
          return (
            <Link
              key={el.id}
              href={el.href}
              aria-label={el.label}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-12 items-center gap-4 rounded-lg px-3 hover:bg-accent',
                active && 'font-bold',
              )}
            >
              <el.icon className="size-6 shrink-0" strokeWidth={active ? 2.5 : 2} />
              <span className="hidden min-[1264px]:inline">{el.label}</span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
```

`nav-items.ts` хранит `id`, `href`, `label`, `icon`. `Sidebar`, `TopBar` и `BottomNav` берут пункты из него. Вторую копию списка не заводи.

### Tailwind

- Сначала выбери `variant` и `size` компонента, затем добавь в `className` только отличия от образца shadcn/ui. Не создавай параллельный набор CSS-классов и не дублируй стили через `style`.
- Бери цвета из темы. Для точного размера из снимка допустим класс вроде `max-w-[470px]`. Проверь светлый и тёмный режимы. Не дублируй ограничение ширины на вложенных блоках.
- Сначала телефон, потом `md:` (768 px) и `min-[1264px]:`.
- Порядок в `className`: место и размер, отступы, рамка и цвет, текст, состояние, экран. Пример: `flex h-12 items-center gap-4 px-3 border bg-background text-sm hover:bg-accent md:h-10`.
- Условный класс — через `cn()`. Не собирай имя класса из кусков: `bg-${color}` не попадёт в сборку.
- Расстояние между соседями — `gap`, не `margin` у каждого.
- Один и тот же длинный `className` в третьем месте — сделай компонент.
- Не добавляй лишних `div`, теней, градиентов и анимаций. Градиент есть только у кольца Story.
- Для скрытого по ширине меню учитывай место: `md:pl-18 min-[1264px]:pl-61` у содержимого.

| Часть                    | Готовые классы                                                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Содержимое рядом с меню  | `min-h-dvh pt-11 pb-13 md:py-0 md:pl-18 min-[1264px]:pl-61`                                                           |
| Лента                    | `mx-auto flex w-full max-w-[470px] flex-col gap-4`                                                                    |
| Профиль                  | `mx-auto w-full max-w-[935px]`                                                                                        |
| Форма настроек           | `mx-auto flex w-full max-w-[610px] flex-col gap-4 p-4`                                                                |
| Сетка постов             | `grid grid-cols-3 gap-1`                                                                                              |
| Плитка сетки             | `relative aspect-square overflow-hidden bg-muted`                                                                     |
| Фото в плитке            | `size-full object-cover`                                                                                              |
| Story и Reel             | `aspect-[9/16] max-h-dvh bg-black`                                                                                    |
| Строка списка            | `flex items-center gap-3 px-4 py-2`                                                                                   |
| Длинное имя              | `min-w-0 truncate`                                                                                                    |
| Верхняя полоса           | `fixed inset-x-0 top-0 z-40 flex h-11 items-center border-b bg-background px-4 md:hidden`                             |
| Нижнее меню              | `fixed inset-x-0 bottom-0 z-40 flex justify-around border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden` |
| Зона нажатия на телефоне | `size-11 md:size-9`                                                                                                   |
| Поле ввода               | `text-base md:text-sm`                                                                                                |

---

## 5. Backend

Все router, service, типы и схема базы: заготовки созданы 24 декабря. Кто какой файл пишет — в [карте сервера](backend.md).

| Файл              | Уже есть                                           | Осталось                                             |
| ----------------- | -------------------------------------------------- | ---------------------------------------------------- |
| `app.ts`          | Лимит JSON, порядок маршрутов, 404 и ошибки в JSON | Проверка `Origin`, 001                               |
| `server.ts`       | Порт проверяется                                   | `HOST`, Socket.IO, остановка по `SIGTERM`, 005 и 012 |
| `database-url.ts` | Пароль кодируется, порт проверяется                | `DATABASE_URL` для деплоя, 005                       |
| `schema.prisma`   | Все таблицы и первая миграция                      | Новые поля по просьбе владельцев                     |
| `*.router.ts`     | Адреса, проверка входа, ответы                     | Ничего                                               |
| `*.service.ts`    | Имена, аргументы, типы ответа                      | Логика вместо `notReady`                             |

### Обязанности файлов

| Файл            | Делает                                                 | Не делает                         |
| --------------- | ------------------------------------------------------ | --------------------------------- |
| `*.router.ts`   | Проверяет вход через `zod`, вызывает service, отвечает | Не трогает Prisma                 |
| `*.service.ts`  | Права, правила, база, транзакция                       | Не знает о `request` и `response` |
| `send-error.ts` | Превращает код в HTTP-ответ                            | Не пишет текст для пользователя   |

### Подключение

```ts
// src/app.ts
import express, { type NextFunction, type Request, type Response } from 'express'
import { requireUser } from './lib/require-user.js'
import { sendError } from './lib/send-error.js'
import { feedRouter } from './modules/feed/feed.router.js'

export const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.use('/api', requireUser, feedRouter)

app.use((_request, response) => sendError(response, 'NOT_FOUND'))

app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
  if (response.headersSent) return next(error)
  if (error instanceof SyntaxError) return sendError(response, 'VALIDATION')
  console.error(error)
  sendError(response, 'SERVER_ERROR')
})
```

Порядок важен: JSON, открытые маршруты, `requireUser`, закрытые маршруты, 404, ошибки. Регистрацию и вход подключай до `requireUser`.

```ts
// src/lib/send-error.ts
import type { ErrorCode, ErrorResponse } from '@instagram/shared'
import type { Response } from 'express'

const statuses: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 400,
  USERNAME_TAKEN: 409,
  SERVER_ERROR: 500,
}

export function sendError(response: Response, code: ErrorCode, field?: string) {
  const body: ErrorResponse = { code, field }
  response.status(statuses[code]).json(body)
}
```

```ts
// src/lib/prisma.ts — один клиент на всё приложение
import { PrismaPg } from '@prisma/adapter-pg'
import { databaseUrl } from '../database-url.js'
import { PrismaClient } from '../generated/prisma/client.js'

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl() }),
})
```

`requireUser` находит сеанс по cookie, кладёт ID в `response.locals.userId` или отвечает `UNAUTHORIZED`. Маршруты берут ID только через `getUserId(response)`.

### Router

```ts
// modules/feed/feed.router.ts
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { getFeed, setPostLike, updateCaption } from './feed.service.js'

const feedQuery = z.object({ cursor: z.uuid().optional() })
const postParams = z.object({ postId: z.uuid() })
const captionBody = z.object({ caption: z.string().trim().max(2200) })

export const feedRouter = Router()

feedRouter.get('/feed', async (request, response) => {
  const query = feedQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getFeed(getUserId(response), query.data.cursor))
})

feedRouter.put('/posts/:postId/like', async (request, response) => {
  const params = postParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setPostLike(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

feedRouter.patch('/posts/:postId', async (request, response) => {
  const params = postParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = captionBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', 'caption')

  const code = await updateCaption(getUserId(response), params.data.postId, body.data.caption)
  if (code) return sendError(response, code)
  response.status(204).end()
})
```

### Service

```ts
// modules/feed/feed.service.ts
import type { ErrorCode, FeedPage } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

const pageSize = 20

// Свой пост, открытый профиль или одобренная подписка.
function visiblePosts(userId: string): Prisma.PostWhereInput {
  return {
    archivedAt: null,
    OR: [
      { authorId: userId },
      { author: { isPrivate: false } },
      { author: { followers: { some: { followerId: userId, status: 'ACCEPTED' } } } },
    ],
  }
}

export async function getFeed(userId: string, cursorId?: string): Promise<FeedPage> {
  const posts = await prisma.post.findMany({
    where: visiblePosts(userId),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    ...(cursorId && { cursor: { id: cursorId }, skip: 1 }),
    include: {
      author: { select: { id: true, username: true, avatarId: true } },
      likes: { where: { userId }, select: { userId: true } },
      _count: { select: { likes: true } },
    },
  })
  const page = posts.slice(0, pageSize)

  return {
    items: page.map((el) => ({
      id: el.id,
      author: el.author,
      caption: el.caption,
      createdAt: el.createdAt.toISOString(),
      liked: el.likes.length > 0,
      likeCount: el.hideLikes && el.authorId !== userId ? null : el._count.likes,
    })),
    nextCursor: posts.length > pageSize ? page[page.length - 1].id : null,
  }
}

export async function setPostLike(userId: string, postId: string): Promise<ErrorCode | undefined> {
  const post = await prisma.post.findFirst({ where: { id: postId, ...visiblePosts(userId) } })
  if (!post) return 'NOT_FOUND'

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.postLike.createMany({
      data: [{ userId, postId }],
      skipDuplicates: true,
    })
    if (count === 0 || post.authorId === userId) return
    // 012: здесь создать уведомление автору через tx.
  })
}

export async function updateCaption(
  userId: string,
  postId: string,
  caption: string,
): Promise<ErrorCode | undefined> {
  const { count } = await prisma.post.updateMany({
    where: { id: postId, authorId: userId },
    data: { caption },
  })
  if (count === 0) return 'NOT_FOUND'
}
```

Почему так:

- `visiblePosts` — одно правило видимости для чтения и лайка. В проекте его даёт модуль `access` (003), копии не заводи.
- Чужая или закрытая запись даёт `NOT_FOUND`: посторонний не узнаёт, что она есть.
- Автор стоит в самом условии `updateMany`. Между проверкой и записью нет зазора.
- `createMany` с `skipDuplicates` выдерживает два одновременных лайка. `count` показывает, нужен ли сигнал.
- `take: 21` показывает, есть ли следующая страница, без второго запроса.
- Скрытый счётчик уходит как `null`. Прятать его только на экране нельзя.
- Если запись-курсор удалили, следующая страница придёт пустой. В 007 проверь этот случай и при необходимости сделай курсор из даты и ID.

### Модели базы

Предложение для Abdullo. Обычно `schema.prisma` и миграции меняет он; Murod и Daler могут добавить свои поля сами, не переписывая применённые миграции.

| Модель                               | Владелец | Уникальность и индексы                                  |
| ------------------------------------ | -------- | ------------------------------------------------------- |
| `User`                               | 001, 002 | `email`, `username` в нижнем регистре                   |
| `Session`                            | 001      | хеш токена; индекс `userId`                             |
| `LoginAttempt`                       | 001      | индекс: аккаунт, адрес, время                           |
| `Follow`                             | 003      | пара подписчик + владелец; индекс владелец + статус     |
| `ChatRestriction`                    | 003      | диалог + владелец профиля                               |
| `SearchHistory`                      | 004      | пользователь + запрос; индекс по времени                |
| `Media`                              | 013      | индекс владельца; назначение, тип, размер, длительность |
| `Post`                               | 006      | индексы: дата + ID, автор + дата                        |
| `PostMedia`                          | 006      | пост + позиция; уникальный `mediaId`                    |
| `PostLike`, `CommentLike`            | 007      | пользователь + объект                                   |
| `Comment`                            | 007      | индексы: пост + дата, родитель                          |
| `SavedPost`, `SavedReel`             | 008      | пользователь + объект; индекс по времени                |
| `Story`, `Reel`                      | 009      | автор + дата                                            |
| `StoryLike`, `ReelLike`, `StoryView` | 009      | пользователь + объект                                   |
| `Conversation`                       | 011      | пара пользователей, меньший ID первым                   |
| `Message`                            | 011      | диалог + дата + ID                                      |
| `MessageReaction`                    | 011      | сообщение + пользователь                                |
| `Notification`                       | 012      | получатель + дата; получатель + прочитано               |

### Адреса API

Адреса из утверждённых планов сохранены, остальные — предложение. Все, кроме регистрации и входа, требуют сеанс.

| Функция | Адреса                                                                                                                                                                                       |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 001     | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/password`                                                                   |
| 002     | `PATCH /api/me/profile`, `GET /api/profiles/:username`, там же `/followers`, `/following`, `/posts`, `/reels`                                                                                |
| 003     | `PUT` и `DELETE /api/follows/:userId`, `GET /api/follow-requests`, `PUT` и `DELETE /api/follow-requests/:id`, `DELETE /api/me/followers/:userId`                                             |
| 004     | `GET /api/search/users?q=`, `GET` и `DELETE /api/me/search-history`, `DELETE /api/me/search-history/:id`                                                                                     |
| 006     | `POST /api/posts`, `GET`, `PATCH`, `DELETE /api/posts/:id`, `PUT` и `DELETE /api/posts/:id/archive`, `GET /api/me/archive`                                                                   |
| 007     | `GET /api/feed`, `PUT`, `DELETE /api/posts/:id/like`, `GET /api/posts/:id/likes`, `GET`, `POST /api/posts/:id/comments`, `DELETE /api/comments/:id`, `PUT`, `DELETE /api/comments/:id/like`  |
| 008     | `GET /api/explore`, `GET /api/me/saved`, `PUT`, `DELETE /api/me/saved/posts/:id`, то же для `reels/:id`                                                                                      |
| 009     | `GET`, `POST /api/stories`, `DELETE /api/stories/:id`, там же `/like`, `/view`, `/viewers`, `GET /api/me/archive/stories`, `GET`, `POST /api/reels`, `GET`, `DELETE /api/reels/:id`, `/like` |
| 011     | `GET`, `POST /api/direct`, `GET`, `POST /api/direct/:id/messages`, `PUT /api/direct/:id/read`, `DELETE /api/messages/:id`, `PUT`, `DELETE /api/messages/:id/reaction`                        |
| 012     | `GET /api/notifications`, `PATCH /api/notifications/:id/read`                                                                                                                                |
| 013     | `POST /api/media`, `GET /api/media/:id`                                                                                                                                                      |

`PUT` ставит, `DELETE` снимает. Повтор запроса ничего не меняет. Ответ без тела — `204`.

### Безопасность

- Пароль хешируй готовой библиотекой (`argon2` или `bcrypt`, спроси у тимлида). Сам алгоритм не пиши.
- Токен сеанса — 32 случайных байта. В базе хранится его хеш.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Path=/`, на публичном адресе `Secure`.
- Для `POST`, `PUT`, `PATCH`, `DELETE` проверяй `Origin`.
- Не пиши в лог пароли, cookie, сообщения и тело запроса.
- Не возвращай `passwordHash`, email чужого человека и путь файла. Поля перечисляй через `select`.
- В неверном входе не уточняй, что именно не совпало.
- Файл читай потоком с лимитом размера. Тип определяй по содержимому. Имя файла создаёт сервер.
- Видео должно отвечать на `Range`, иначе iPhone его не проиграет.

### События Socket.IO

- При подключении проверь ту же cookie сеанса. Нет сеанса — откажи.
- Пользователь входит в комнату `user:<id>`. Комнату выбирает сервер.
- Сначала транзакция, потом сигнал: `{ id, kind, actorId, recipientId, targetId }`.
- После переподключения клиент запрашивает пропущенное через API и объединяет по `id`.
- При выходе отключи соединения этого сеанса.
- Передачу Socket.IO через прокси Next.js проверь первой задачей 012. Не проходит — остановись и спроси, какой адрес использовать.

```tsx
useEffect(() => {
  const handleMessage = (message: Message) => {
    setMessages((prev) =>
      prev.find((el) => el.id === message.id) !== undefined ? prev : [...prev, message],
    )
  }

  socket.on('message:new', handleMessage)
  return () => {
    socket.off('message:new', handleMessage)
  }
}, [])
```

---

## 6. Тесты

```tsx
test('[007-AC11] отказ сервера не меняет счётчик', async () => {
  vi.mocked(togglePostLike).mockResolvedValue('NOT_FOUND')
  render(<LikeButton postId="1" initialLiked={false} initialCount={2} />)

  fireEvent.click(screen.getByRole('button', { name: 'Нравится' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Не найдено.')
  expect(screen.getByText('Нравится: 2')).toBeTruthy()
})
```

- В начале имени теста — ID критерия.
- Ищи по роли и имени, как пользователь. Не ищи по классу.
- После каждого теста вызывай `cleanup()`.
- На сервере проверь: гость, чужой аккаунт, повтор, граница, успех.
- Правила базы проверяй на настоящей тестовой PostgreSQL. Подмена Prisma их не доказывает.
- `page.test.tsx` главной: `FeedScreen` подмени через `vi.mock`, проверку заголовка не меняй.

---

## 7. Проверка перед «готово»

- [ ] Файл лежит в папке своей функции, имена как в разделе 2.
- [ ] Нет ничего лишнего из списка «не использовать без необходимости».
- [ ] В `map` стоит `key={el.id}`.
- [ ] У каждого запроса есть загрузка, ошибка и защита от двойного нажатия.
- [ ] У каждого списка есть пустое состояние.
- [ ] Окно закрывается только после успеха, удаление просит подтверждение.
- [ ] Для каждого элемента проверен аналог в shadcn/ui. Включая загрузку, пустой список и ошибку, нет самодельных копий элементов управления.
- [ ] Иконки взяты из `lucide-react`, классы Tailwind упорядочены, цвета взяты из темы, условные классы переданы через `cn()`.
- [ ] 390 и 1440, светлая и тёмная тема, RU и EN, клавиатура.
- [ ] Права проверены на сервере, вход проверен через `zod`.
- [ ] В ответе нет скрытых данных.
- [ ] `useEffect` очищает таймер, слушатель или сокет.
- [ ] `npm run check` и `npm run e2e` прошли, вывод показан.

Отчёт: что было, что стало, файлы, проверки, что осталось. Непроверенное так и называй.
