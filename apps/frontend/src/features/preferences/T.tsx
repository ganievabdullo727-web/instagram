'use client'

import { useText } from './PreferencesProvider'

interface TProps {
  text: string
}

// Тарҷума дар server component: <T text="Настройки" />
export default function T({ text }: TProps) {
  const { t } = useText()
  return t(text)
}
