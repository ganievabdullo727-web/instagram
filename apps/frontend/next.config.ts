import type { NextConfig } from 'next'

// Браузер обращается к /api того же адреса, Next.js передаёт запрос серверу Express.
// API_URL читается при сборке: задайте её до npm run build.
const apiUrl = process.env.API_URL ?? 'http://127.0.0.1:4000'

const nextConfig: NextConfig = {
  experimental: {
    proxyClientMaxBodySize: '55mb',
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
