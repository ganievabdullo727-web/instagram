import { getAuthMethods } from '@/features/account/account.server'
import LoginScreen from '@/features/account/LoginScreen'
import { errorMessages } from '@/lib/error-messages'

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams
  // Танҳо рамзҳои худамонро нишон медиҳем, матни бегонаро аз суроға не.
  const known = error === 'BANNED' || error === 'SOCIAL_FAILED'
  return (
    <main>
      <LoginScreen
        methods={await getAuthMethods()}
        initialError={known ? errorMessages[error] : ''}
      />
    </main>
  )
}
