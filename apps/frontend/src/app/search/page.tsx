import SearchBox from '@/features/search/SearchBox'
import { getSearchHistory } from '@/features/search/search.server'
import T from '@/features/preferences/T'

export default async function SearchPage() {
  const initialHistory = await getSearchHistory()
  return (
    <main className="mx-auto grid w-full max-w-xl gap-4 px-4 py-6 md:px-6 md:py-10">
      <h1 className="text-xl font-semibold">
        <T text="Поиск" />
      </h1>
      <SearchBox initialHistory={initialHistory} />
    </main>
  )
}
