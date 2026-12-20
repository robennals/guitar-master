import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Let the dev server hand its scripts to http://127.0.0.1 as well as http://localhost.
  allowedDevOrigins: ['127.0.0.1'],
  // Lesson files are read from disk at build/render time.
  outputFileTracingIncludes: { '/**': ['./content/**/*'] },
};

export default nextConfig;
