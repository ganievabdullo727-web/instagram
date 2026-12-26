import BackHeader from '@/features/interface/BackHeader'
import PushSwitch from '@/features/push/PushSwitch'

export default function NotificationSettingsPage() {
  return (
    <main className="mx-auto grid w-full max-w-md gap-4 px-4 py-6">
      <BackHeader title="Уведомления" />
      <PushSwitch />
    </main>
  )
}
