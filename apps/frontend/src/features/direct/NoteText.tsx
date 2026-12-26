import { Fragment } from 'react'
import Link from 'next/link'

interface NoteTextProps {
  text: string
  // Дар тиреза ном ба профил мебарад. Дар қатор худи заметка тугма аст, дохилаш линк мондан мумкин не.
  links?: boolean
}

// @номро ҷудо нишон медиҳад. Матни дигар ҳамон хел мемонад.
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
