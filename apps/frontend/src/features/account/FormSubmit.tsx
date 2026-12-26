'use client'

import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'

interface FormSubmitProps {
  label: string
  saving: boolean
  error: string
}

// Охири форма: хатои сервер ва тугма.
export default function FormSubmit({ label, saving, error }: FormSubmitProps) {
  const { t } = useText()
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
      <Button type="submit" className="h-11 font-semibold" disabled={saving}>
        {t(saving ? 'Подождите…' : label)}
      </Button>
    </>
  )
}
