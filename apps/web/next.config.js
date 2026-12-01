

// Biometric sidecar origin (browser calls it directly for frames/selfie). Pulled
// from the public env var so it is never hardcoded; when unset, connect-src is
// left untouched (no sidecar wired yet). Parsed to an origin so only the scheme+
// host+port is allow-listed, not a full path.
let BIOMETRIC_SIDECAR_ORIGIN = "";
try {
  const raw = process.env.NEXT_PUBLIC_BIOMETRIC_SIDECAR_URL;
  if (raw) BIOMETRIC_SIDECAR_ORIGIN = new URL(raw).origin;
} catch {
  // Invalid URL in env — leave empty; the missing-config error is surfaced in the
  // UI (LivenessChallenge), not silently papered over by a bad CSP entry.
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options",            value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options",      value: "nosniff" },
          { key: "Referrer-Policy",             value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy",          value: "camera=(self), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security",   value: "max-age=63072000; includeSubDomains; preload" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data:",
              // Node API (session lifecycle) + sidecar origin (frames/selfie/challenges,
              // appended only when NEXT_PUBLIC_BIOMETRIC_SIDECAR_URL is set). Without the
              // sidecar origin here, every browser->sidecar fetch is CSP-blocked.
              "connect-src 'self' https://infinitswap-api.onrender.com wss://infinitswap-api.onrender.com" +
                (BIOMETRIC_SIDECAR_ORIGIN ? ` ${BIOMETRIC_SIDECAR_ORIGIN}` : ""),
              "frame-ancestors 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;