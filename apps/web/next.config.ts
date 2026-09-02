import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  reactCompiler: true,
  transpilePackages: ['@altshelf/ui'],
  images: {
    // Icons and screenshots come from hundreds of source hosts; the optimizer is the cache that shields them.
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
    minimumCacheTTL: 60 * 60 * 24 * 30
  }
}

export default nextConfig
