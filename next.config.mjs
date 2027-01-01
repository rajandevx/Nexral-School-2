/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  compress: true,
  allowedDevOrigins: ['*.run.app', 'localhost', '127.0.0.1'],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: '/portal.html' },
        { source: '/login', destination: '/portal.html' },
        { source: '/:role(student|teacher|principal|accountant|librarian|admin)', destination: '/portal.html' },
        { source: '/:role(student|teacher|principal|accountant|librarian|admin)/:path*', destination: '/portal.html' },
      ],
    }
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
      {
        source: '/(avatars|assets)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/(portal-app|portal-features|portal-router|portal-dashboards|portal-services|lucide-subset)\\.js',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/(portal-theme|portal-tailwind|student-portal)\\.css',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/(student-welcome|entrance-school)\\.webp',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/nexral-entrance\\.(js|css)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/login-(sky|school|foliage)\\.webp',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=604800' },
        ],
      },
    ]
  },
}

export default nextConfig
