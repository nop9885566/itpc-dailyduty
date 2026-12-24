import type { NextConfig } from 'next';

const nextConfig: NextConfig = process.env.VERCEL
  ? {}
  : { basePath: '/dailyduty' };

export default nextConfig;
