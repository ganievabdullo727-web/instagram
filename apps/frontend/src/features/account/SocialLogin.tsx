'use client'

import Link from 'next/link'
import { Smartphone } from 'lucide-react'
import type { AuthMethods } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import GoogleIcon from './GoogleIcon'

interface SocialLoginProps {
  methods: AuthMethods
}

// Вход бо Google ва SMS. Дар сервер танзим нашуда бошад, тугма намоён нест.
export default function SocialLogin({ methods }: SocialLoginProps) {
  const { t } = useText()
  if (!methods.google && !methods.sms) return null

  return (
    <div className="grid gap-2 border-t pt-6">
      {methods.google && (
        <Button asChild variant="secondary" className="h-11">
          {/* Линки оддӣ: сервер худаш ба Google мебарад */}
          <a href="/api/auth/google">
            <GoogleIcon /> {t('Войти через Google')}
          </a>
        </Button>
      )}
      {methods.sms && (
        <Button asChild variant="secondary" className="h-11">
          <Link href="/login/phone">
            <Smartphone aria-hidden="true" /> {t('Войти по SMS')}
          </Link>
        </Button>
      )}
    </div>
  )
}
