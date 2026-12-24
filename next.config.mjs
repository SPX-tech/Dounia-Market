/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // The container is read-only in production: refreshed pages stay in memory.
  experimental: { isrFlushToDisk: false },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'api.douniamarket.com', pathname: '/media/**' },
      { protocol: 'https', hostname: 'api.douniamarket.com', pathname: '/storage/**' },
    ],
  },
}

export default nextConfig
