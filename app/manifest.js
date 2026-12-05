export default function manifest() {
  return {
    name: 'BP Glow', short_name: 'BP Glow', start_url: '/', display: 'standalone',
    background_color: '#09090b', theme_color: '#09090b',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
