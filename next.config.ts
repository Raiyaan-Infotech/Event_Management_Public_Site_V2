import type { NextConfig } from 'next';

/**
 * Security headers on every page (2026-12-18, AI-CHECKLIST #8). Vercel adds only
 * HSTS by itself. These stop the site being shown inside another site's frame
 * (clickjacking: a hidden admin page under a fake button), stop browsers guessing
 * a file's type, and keep full URLs out of the Referer sent to other sites.
 * Framing by this same site stays allowed (previews, srcdoc editors).
 */
const SECURITY_HEADERS = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
  reactStrictMode: true,
  // Tenant logos and hero images come from wherever the admin uploaded them
  // (S3/media host), and the set is open-ended across tenants, so the image
  // host allowlist has to be configured rather than hardcoded.
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
