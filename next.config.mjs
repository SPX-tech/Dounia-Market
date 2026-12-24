/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'api.douniamarket.com', pathname: '/media/**' },
      { protocol: 'https', hostname: 'api.douniamarket.com', pathname: '/storage/**' },
    ],
  },
}

export default nextConfig
