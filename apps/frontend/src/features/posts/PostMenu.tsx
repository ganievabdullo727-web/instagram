'use client'

import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import type { Post, UpdatePostInput } from '@instagram/shared'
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

interface PostMenuProps {
  post: Post
  saving: boolean
  onSave: (input: UpdatePostInput) => Promise<void>
}

export default function PostMenu({ post, saving, onSave }: PostMenuProps) {
  const [open, setOpen] = useState(false)

  const actions = [
    {
      id: 'edit',
      label: 'Редактировать',
      onSelect: () => setOpen(true),
    },
    {
      id: 'likes',
      label: post.hideLikes
        ? 'Показывать число отметок «Нравится»'
        : 'Скрыть число отметок «Нравится» от других',
      onSelect: () => onSave({ hideLikes: !post.hideLikes }),
    },
    {
      id: 'comments',
      label: post.commentsDisabled ? 'Включить комментарии' : 'Выключить комментарии',
      onSelect: () => onSave({ commentsDisabled: !post.commentsDisabled }),
    },
  ]

  return (
    <>
      {/* Меню на телефоне */}
      <DropdownMenu>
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
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Меню на компьютере */}
      <Dialog>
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
              <DialogClose key={el.id} asChild>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-12 rounded-none border-0 border-b border-border text-sm font-normal focus-visible:ring-inset"
                  disabled={saving}
                  onClick={el.onSelect}
                >
                  {el.label}
                </Button>
              </DialogClose>
            ))}
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                className="h-12 rounded-none border-0 text-sm font-normal focus-visible:ring-inset"
              >
                Отмена
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>

      {/* Редактирование описания */}
      {open && <DialogEditCaption post={post} onClose={() => setOpen(false)} />}
    </>
  )
}
