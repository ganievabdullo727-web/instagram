import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/features/account/account.server'
import { getExplore, getSaved } from './explore.server'
import ExploreGrid from './ExploreGrid'
import T from '@/features/preferences/T'

interface ExploreScreenProps {
  saved?: boolean
}

export default async function ExploreScreen({ saved = false }: ExploreScreenProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const page = saved ? await getSaved() : await getExplore()

  return (
    <main className="mx-auto flex w-full max-w-[1060px] flex-col gap-3 pt-3 pb-8 md:px-6 md:pt-6">
      {saved ? (
        <header className="space-y-1 px-4 md:px-0">
          <h1 className="text-xl font-semibold">
            <T text="Сохранённое" />
          </h1>
          <p className="text-sm text-muted-foreground">
            <T text="Видно только вам" />
          </p>
        </header>
      ) : (
        <header className="mx-auto w-full max-w-xl px-4">
          <h1 className="sr-only">
            <T text="Интересное" />
          </h1>
          <Button
            asChild
            variant="secondary"
            className="h-11 w-full justify-start rounded-full text-muted-foreground"
          >
            <Link href="/search">
              <Search />
              <T text="Поиск" />
            </Link>
          </Button>
        </header>
      )}
      <ExploreGrid key={user.id} initialPage={page} saved={saved} />
    </main>
  )
}
