import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Let the dev server hand its scripts to http://127.0.0.1 as well as http://localhost.
  allowedDevOrigins: ['127.0.0.1'],
  // Next's badge would cover Play on lesson cards. Errors still show.
  devIndicators: false,
  // Lesson files are read from disk at build/render time.
  outputFileTracingIncludes: { '/**': ['./content/**/*'] },
  // Chord progressions were first published at /sequences.
  redirects: () => [{ source: '/sequences/:path*', destination: '/progressions/:path*', permanent: true }],
};

export default nextConfig;
