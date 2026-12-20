import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Lesson files are read from disk at build/render time.
  outputFileTracingIncludes: { '/**': ['./content/**/*'] },
};

export default nextConfig;
