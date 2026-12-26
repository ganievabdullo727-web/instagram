import type { MetadataRoute } from 'next'

// Барои «Ба экрани асосӣ илова кардан». Дар iPhone push танҳо ҳамин хел кор мекунад.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Instagram Team',
    short_name: 'Instagram',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#000000',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
