import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:3100', locale: 'ru-RU', channel: process.env.PW_CHANNEL },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: [
    { command: 'npm run start -w apps/frontend -- -p 3100', url: 'http://127.0.0.1:3100' },
    {
      command: 'npm start -w apps/backend',
      env: { PORT: '4100' },
      url: 'http://127.0.0.1:4100/health',
    },
  ],
})
