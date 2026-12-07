import type { MetadataRoute } from 'next';

/** Lets phones add Hassify to the home screen with its icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Hassify CV',
    short_name: 'Hassify CV',
    start_url: '/home',
    display: 'standalone',
    background_color: '#F7F4EE',
    theme_color: '#2443B5',
    icons: [
      { src: '/brand/hassify-icon-192.png?v=ink', sizes: '192x192', type: 'image/png' },
      { src: '/brand/hassify-icon-512.png?v=ink', sizes: '512x512', type: 'image/png' },
      { src: '/logo.svg?v=ink', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
