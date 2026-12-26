import type { ReactNode } from 'react'

interface GuestBackgroundProps {
  children: ReactNode
}

// Видеои фон барои вход ва регистрация. Дар телефон ҳаракат хомӯш бошад, танҳо сурат мемонад.
export default function GuestBackground({ children }: GuestBackgroundProps) {
  return (
    <main className="relative isolate grid min-h-dvh place-items-center px-4 py-8">
      <div className="fixed inset-0 -z-10 bg-black bg-[url(/login-background.jpg)] bg-cover bg-center">
        <video
          className="size-full object-cover motion-reduce:hidden"
          src="/login-background.mp4"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
        />
      </div>
      <div className="w-full max-w-sm rounded-3xl border bg-background/95 shadow-2xl dark:bg-background/80 backdrop-blur-xl">
        {children}
      </div>
    </main>
  )
}
