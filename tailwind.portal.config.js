/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './public/portal.html',
    './public/portal-app.js',
    './public/portal-features.js',
    './public/portal-dashboards.js',
    './public/portal-router.js',
    './public/portal-services.js',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#1A73E8',
          hover: '#1557B0',
          light: '#E8F0FE',
          dark: '#0D47A1',
        },
        portalBg: '#F8F9FA',
        sageCard: '#E4EDE1',
        sageIcon: '#79A854',
        blushCard: '#F7E1E4',
        blushIcon: '#E84871',
        lavenderCard: '#E4E0F3',
        lavenderIcon: '#55419D',
        skyCard: '#DFEFF5',
        skyIcon: '#4EA5BD',
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(16, 24, 40, 0.04), 0 1px 4px -1px rgba(16, 24, 40, 0.02)',
        card: '0 4px 24px -2px rgba(15, 23, 42, 0.06), 0 1px 4px -1px rgba(15, 23, 42, 0.04)',
        float: '0 12px 32px -4px rgba(26, 115, 232, 0.22), 0 4px 12px -2px rgba(15, 23, 42, 0.08)',
        btn: '0 4px 14px 0 rgba(26, 115, 232, 0.35)',
      },
    },
  },
}
