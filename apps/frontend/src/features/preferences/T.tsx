'use client'

import { useText } from './PreferencesProvider'

interface TProps {
  text: string
}

// Перевод подписи внутри серверного компонента: <T text="Настройки" />
export default function T({ text }: TProps) {
  const { t } = useText()
  return t(text)
}
