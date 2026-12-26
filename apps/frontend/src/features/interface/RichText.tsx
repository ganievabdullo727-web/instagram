import Link from 'next/link'

interface RichTextProps {
  text: string
}

const pattern = /(#[\p{L}\p{N}_]{1,50}|@[a-zA-Z0-9._]{1,30})/gu

// Матн, ки дар он #хештег ва @ном линк мешаванд.
export default function RichText({ text }: RichTextProps) {
  return text.split(pattern).map((el, index) => {
    if (el.length < 2 || (el[0] !== '#' && el[0] !== '@')) return el
    // Нуқта дар охири ҷумла қисми ном нест: «бо @anna.»
    const name = el[0] === '@' ? el.replace(/\.+$/, '') : el
    if (name.length < 2) return el
    const href =
      el[0] === '#'
        ? '/tags/' + encodeURIComponent(name.slice(1).toLowerCase())
        : '/profile/' + name.slice(1).toLowerCase()
    return (
      <span key={index}>
        <Link href={href} className="text-link hover:underline">
          {name}
        </Link>
        {el.slice(name.length)}
      </span>
    )
  })
}
