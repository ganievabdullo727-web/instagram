'use client'

import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import type { ErrorCode, Post, UpdatePostInput } from '@instagram/shared'
import { errorMessages } from '@/lib/error-messages'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import DialogEditCaption from './DialogEditCaption'

type Menu = 'mobile' | 'desktop' | 'edit' | 'savingMobile' | 'savingDesktop' | null

interface PostMenuProps {
  post: Post
  onSave: (input: UpdatePostInput) => Promise<ErrorCode | undefined>
}

export default function PostMenu({ post, onSave }: PostMenuProps) {
  const [menu, setMenu] = useState<Menu>(null)
  const [error, setError] = useState('')
  const saving = menu === 'savingMobile' || menu === 'savingDesktop'

  const handleOpen = (target: 'mobile' | 'desktop', open: boolean) => {
    if (saving) return
    if (open) {
      setError('')
      setMenu(target)
      return
    }
    // Radix запрашивает закрытие сразу после выбора команды.
    setMenu((current) => (current === target ? null : current))
  }

  const handleSave = async (input: UpdatePostInput) => {
    if (menu !== 'mobile' && menu !== 'desktop') return
    setError('')
    setMenu(menu === 'mobile' ? 'savingMobile' : 'savingDesktop')
    const code = await onSave(input)
    if (code) {
      setError(errorMessages[code])
      setMenu(menu)
      return
    }
    setMenu(null)
  }

  const feedback = (
    <>
      {saving && (
        <p role="status" className="p-3 text-sm">
          Сохранение…
        </p>
      )}
      {error && (
        <p role="alert" className="p-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  )

  const actions = [
    {
      id: 'edit',
      label: 'Редактировать',
      onSelect: () => setMenu('edit'),
    },
    {
      id: 'likes',
      label: post.hideLikes
        ? 'Показывать число отметок «Нравится»'
        : 'Скрыть число отметок «Нравится» от других',
      onSelect: () => handleSave({ hideLikes: !post.hideLikes }),
    },
    {
      id: 'comments',
      label: post.commentsDisabled ? 'Включить комментарии' : 'Выключить комментарии',
      onSelect: () => handleSave({ commentsDisabled: !post.commentsDisabled }),
    },
  ]

  return (
    <>
      {/* Меню на телефоне */}
      <DropdownMenu
        open={menu === 'mobile' || menu === 'savingMobile'}
        onOpenChange={(open) => handleOpen('mobile', open)}
      >
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 md:hidden"
            aria-label="Меню публикации"
            disabled={saving}
          >
            <Ellipsis className="size-6" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-24px)] rounded-2xl p-1">
          {actions.map((el) => (
            <DropdownMenuItem
              key={el.id}
              className="min-h-12 cursor-pointer px-3 text-sm"
              disabled={saving}
              onSelect={el.onSelect}
            >
              {el.label}
            </DropdownMenuItem>
          ))}
          {feedback}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Меню на компьютере */}
      <Dialog
        open={menu === 'desktop' || menu === 'savingDesktop'}
        onOpenChange={(open) => handleOpen('desktop', open)}
      >
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden md:inline-flex md:size-9"
            aria-label="Меню публикации"
            disabled={saving}
          >
            <Ellipsis className="size-6" />
          </Button>
        </DialogTrigger>
        <DialogContent
          showCloseButton={false}
          className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[420px]"
        >
          <DialogTitle className="sr-only">Меню публикации</DialogTitle>
          <DialogDescription className="sr-only">Действия автора</DialogDescription>
          <div className="flex flex-col">
            {actions.map((el) => (
              <Button
                key={el.id}
                type="button"
                variant="ghost"
                className="h-12 rounded-none border-0 border-b border-border text-sm font-normal focus-visible:ring-inset"
                disabled={saving}
                onClick={el.onSelect}
              >
                {el.label}
              </Button>
            ))}
            {feedback}
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                disabled={saving}
                className="h-12 rounded-none border-0 text-sm font-normal focus-visible:ring-inset"
              >
                Отмена
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>

      {/* Редактирование описания */}
      {menu === 'edit' && <DialogEditCaption post={post} onClose={() => setMenu(null)} />}
    </>
  )
}
