import type { NextConfig } from 'next'

const csp = [
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  'frame-src https://www.youtube-nocookie.com',
].join('; ')

const noindex = { key: 'X-Robots-Tag', value: 'noindex, nofollow' }

const config: NextConfig = {
  // 개발 서버와 겹치지 않게 빌드하려면 NEXT_DIST_DIR=.next-build 를 준다.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  async headers() {
    return [
      {
        source: '/((?!api/files/).*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      { source: '/reset/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, noindex] },
      ...['/nanum', '/me', '/login', '/signup', '/pending', '/forgot-password', '/admin/:path*', '/board/:slug/write', '/board/:slug/:id/edit']
        .map((source) => ({ source, headers: [noindex] })),
    ]
  },
}

export default config
