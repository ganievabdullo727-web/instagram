import { Fragment } from 'react'
import Link from 'next/link'

interface NoteTextProps {
  text: string
  // В окне имя ведёт в профиль. В ряду облако само является кнопкой, вложить в неё ссылку нельзя.
  links?: boolean
}

// Выделяет упоминания @имя. Остальной текст остаётся как есть.
export default function NoteText({ text, links = false }: NoteTextProps) {
  const parts = text.split(/(@[A-Za-z0-9._]*[A-Za-z0-9_])/).map((el, index) => ({ id: index, el }))
  return parts.map(({ id, el }) => {
    if (!el.startsWith('@') || el.length < 2) return <Fragment key={id}>{el}</Fragment>
    if (!links) {
      return (
        <span key={id} className="font-semibold text-primary">
          {el}
        </span>
      )
    }
    return (
      <Link
        key={id}
        href={'/profile/' + el.slice(1).toLowerCase()}
        className="font-semibold text-primary hover:underline"
      >
        {el}
      </Link>
    )
  })
}
