'use client'

import { useRef, type ReactNode, type Ref } from 'react'
import { Button } from '@/components/ui/button'

interface FileButtonProps {
  label: string
  // Номи худи майдони файл барои хонандаи экран.
  inputLabel: string
  className?: string
  disabled?: boolean
  ref?: Ref<HTMLButtonElement>
  onFile: (file: File) => void
  children: ReactNode
}

// Тугма, ки интихоби суратро мекушояд.
export default function FileButton({
  label,
  inputLabel,
  className,
  disabled,
  ref,
  onFile,
  children,
}: FileButtonProps) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button
        ref={ref}
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        className={className}
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        hidden
        aria-label={inputLabel}
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
    </>
  )
}
