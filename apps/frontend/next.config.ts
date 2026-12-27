import type { NextConfig } from 'next'

// Браузер обращается к /api того же адреса, Next.js передаёт запрос серверу Express.
// API_URL читается при сборке: задайте её до npm run build.
const apiUrl = process.env.API_URL ?? 'http://127.0.0.1:4000'

const nextConfig: NextConfig = {
  experimental: {
    proxyClientMaxBodySize: '55mb',
  },
  // Сарлавҳаҳои бехатарӣ барои ҳамаи саҳифаҳо.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Сайти моро дар дохили сайти дигар кушодан мумкин нест.
          { key: 'X-Frame-Options', value: 'DENY' },
          // Браузер типи файлро худаш тахмин намекунад.
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Ба сайтҳои дигар суроғаи пурраи саҳифаро намегӯем.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Камера ва микрофон танҳо барои худи мо, ҷойи одам ба касе лозим нест.
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=()' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      {
        source:
          '/:path((?!api(?:/|$)|_next(?:/|$)|login/?$|register/?$|sw\\.js$|manifest\\.webmanifest$|icon-\\d+\\.png$|login-background\\.(?:mp4|jpg)$|favicon\\.ico$).*)',
        missing: [{ type: 'cookie' as const, key: 'session' }],
        destination: '/login',
        permanent: false,
      },
    ]
  },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }]
  },
}

export default nextConfig
