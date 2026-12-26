// Service worker: push-ро мегирад, вақте сайт пӯшида аст.
self.addEventListener('push', (event) => {
  const { title, body, url } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(title, { body, icon: '/icon-192.png', data: { url } }),
  )
})

// Хабарро пахш карданд: вкладкаи кушодаро нишон медиҳем ё нав мекушоем.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { url } = event.notification.data
  const open = async () => {
    const tabs = await self.clients.matchAll({ type: 'window' })
    if (tabs.length === 0) return self.clients.openWindow(url)
    await tabs[0].focus()
    return tabs[0].navigate(url)
  }
  event.waitUntil(open())
})
