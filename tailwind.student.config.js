/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./public/student-portal.html'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
      },
      colors: {
        portalBg: '#F8F9FA',
        sageCard: '#E6EFE6',
        sageIcon: '#79A854',
        blushCard: '#FBE7EA',
        blushIcon: '#E84871',
        lavenderCard: '#EAE6F7',
        lavenderIcon: '#55419D',
        skyCard: '#E3F3F8',
        skyIcon: '#4EA5BD',
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(16, 24, 40, 0.04), 0 1px 4px -1px rgba(16, 24, 40, 0.02)',
        card: '0 4px 20px -4px rgba(16, 24, 40, 0.05)',
      },
    },
  },
}
