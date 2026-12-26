// Push дар ҳамин браузер: фаъол кардан ва хомӯш кардан.
import { api } from '@/lib/api'

export function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export async function getSubscription() {
  if (!isPushSupported()) return null
  const registration = await navigator.serviceWorker.getRegistration()
  return (await registration?.pushManager.getSubscription()) ?? null
}

// Матни хато ё ҳеҷ чиз.
export async function enablePush() {
  try {
    const { data } = await api.get<{ key: string | null }>('/push')
    if (!data.key) return 'Уведомления на этом сервере выключены.'
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return 'Разрешите уведомления в настройках браузера.'
    await navigator.serviceWorker.register('/sw.js')
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: data.key,
    })
    const { endpoint, keys } = subscription.toJSON()
    await api.put('/push', { endpoint, keys })
  } catch {
    return 'Не удалось включить уведомления.'
  }
}

// Ҳангоми баромадан ҳам лозим: то хабари ман ба одами дигар наравад.
export async function disablePush() {
  try {
    const subscription = await getSubscription()
    if (!subscription) return
    await api.delete('/push', { data: { endpoint: subscription.endpoint } })
    await subscription.unsubscribe()
  } catch {
    return 'Не удалось выключить уведомления.'
  }
}
