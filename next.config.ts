import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(self)' },
        ],
      },
      {
        source: '/api/(ustaz-ai|tts|asr|health)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ]
  },
  allowedDevOrigins: [
    "**.run.app",
    "**.a.run.app",
    "**.googleusercontent.com",
    "**.google.com",
    "**.web.app",
    "**.firebaseapp.com",
    "**.cloud.goog",
    ...(process.env.APP_URL
      ? (() => {
          try {
            return [new URL(process.env.APP_URL).hostname];
          } catch {
            return [];
          }
        })()
      : []),
  ],
};

export default nextConfig;
