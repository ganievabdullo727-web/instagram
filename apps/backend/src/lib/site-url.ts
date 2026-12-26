// Суроғаҳое, ки сайти мо дар онҳо кор мекунад. Дархост аз сайти дигар қабул намешавад.
export function allowedOrigins() {
  if (process.env.WEB_ORIGIN) return [process.env.WEB_ORIGIN]
  // Дар Vercel платформа суроғаҳоро худаш мегӯяд.
  const hosts = [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_URL,
  ].filter(Boolean)
  if (hosts.length > 0) return hosts.map((el) => 'https://' + el)
  return ['http://127.0.0.1:3000', 'http://localhost:3000', 'http://127.0.0.1:3100']
}

export function siteUrl() {
  return allowedOrigins()[0]
}
