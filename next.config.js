/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co' },
    ],
  },
  // Next.js 15+ moved this out of experimental
  serverExternalPackages: ['stripe'],
}

module.exports = nextConfig
