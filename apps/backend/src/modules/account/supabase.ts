import { createHash, randomBytes } from 'node:crypto'

// Supabase Auth танҳо мегӯяд, ки ин email, телефон ё Google воқеан аз они ҳамин одам аст.
// Сеанс ва профил дар базаи худамон мемонанд.
const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_ANON_KEY

export const supabaseReady = !!url && !!key

export type Identity = {
  authId: string
  email: string | null
  phone: string | null
  fullName: string
}

type SupabaseUser = {
  id: string
  email?: string
  email_confirmed_at?: string
  phone?: string
  phone_confirmed_at?: string
  user_metadata?: { full_name?: string; name?: string }
}

async function post<Data>(path: string, body: unknown): Promise<Data | null> {
  const response = await fetch(`${url}/auth/v1${path}`, {
    method: 'POST',
    headers: { apikey: key ?? '', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) {
    // Сабаб дар лог мемонад, бе email ва телефон.
    const { error_code } = (await response.json().catch(() => ({}))) as { error_code?: string }
    console.error('Supabase Auth:', path.split('?')[0], response.status, error_code)
    return null
  }
  return (await response.json()) as Data
}

// Танҳо email ва телефони тасдиқшуда ба кор меояд.
function toIdentity(user: SupabaseUser): Identity {
  return {
    authId: user.id,
    email: user.email && user.email_confirmed_at ? user.email.toLowerCase() : null,
    phone: user.phone && user.phone_confirmed_at ? user.phone : null,
    fullName: (user.user_metadata?.full_name ?? user.user_metadata?.name ?? '').slice(0, 100),
  }
}

// PKCE: сирр дар cookie-и браузер мемонад. Линки дуздида бе он кор намекунад.
export function newVerifier() {
  const verifier = randomBytes(32).toString('base64url')
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') }
}

export function googleUrl(challenge: string, redirectTo: string) {
  const query = new URLSearchParams({
    provider: 'google',
    redirect_to: redirectTo,
    code_challenge: challenge,
    code_challenge_method: 's256',
  })
  return `${url}/auth/v1/authorize?${query}`
}

// Google ё линки email бо code бармегардад, онро ба одам иваз мекунем.
export async function exchangeCode(code: string, verifier: string): Promise<Identity | null> {
  const data = await post<{ user: SupabaseUser }>('/token?grant_type=pkce', {
    auth_code: code,
    code_verifier: verifier,
  })
  return data && toIdentity(data.user)
}

export async function sendEmailLink(email: string, challenge: string, redirectTo: string) {
  const query = new URLSearchParams({ redirect_to: redirectTo })
  return post(`/otp?${query}`, {
    email,
    create_user: true,
    code_challenge: challenge,
    code_challenge_method: 's256',
  })
}

export async function sendSmsCode(phone: string) {
  return post('/otp', { phone, create_user: true })
}

export async function checkSmsCode(phone: string, token: string): Promise<Identity | null> {
  const data = await post<{ user: SupabaseUser }>('/verify', { type: 'sms', phone, token })
  return data && toIdentity(data.user)
}
