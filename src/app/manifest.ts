import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'QuranPulse - App Mengaji AI Malaysia',
    short_name: 'QuranPulse',
    description:
      'Belajar mengaji Iqra 1-6, baca & fahami Al-Quran, Ustaz AI Mazhab Syafie, dan waktu solat JAKIM. 100% bebas iklan.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#1a1a4a',
    theme_color: '#1a1a4a',
    lang: 'ms-MY',
    orientation: 'portrait',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
