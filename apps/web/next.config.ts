import type { NextConfig } from 'next';

const apiDestination =
  process.env.API_INTERNAL_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'http://api:3001/api/:path*'
    : 'http://localhost:3001/api/:path*');

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: apiDestination,
      },
    ];
  },
};

export default nextConfig;
