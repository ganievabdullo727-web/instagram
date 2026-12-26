import BackHeader from '@/features/interface/BackHeader'
import T from '@/features/preferences/T'
import BlockedList from '@/features/safety/BlockedList'
import { getPeople } from '@/features/safety/safety.server'
import { errorMessages } from '@/lib/error-messages'

export default async function BlockedPage() {
  const people = await getPeople('blocked')
  return (
    <main className="mx-auto grid w-full max-w-md gap-4 px-4 py-6">
      <BackHeader title="Заблокированные" />
      {people && <BlockedList initialItems={people} />}
      {!people && (
        <p role="alert" className="text-destructive">
          <T text={errorMessages.SERVER_ERROR} />
        </p>
      )}
    </main>
  )
}
