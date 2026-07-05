import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@delta-hms/shared'],
  output: 'standalone',
};

export default nextConfig;
