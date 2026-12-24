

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

// NEXT_PUBLIC_BIOMETRIC_GRACE_DEADLINE (Phase 5): ISO date the biometric grace
// window closes, for a client-side "verify by <date>" banner. NEXT_PUBLIC_* vars
// are inlined into the browser bundle by Next automatically — no plumbing here is
// required; the landing team reads process.env.NEXT_PUBLIC_BIOMETRIC_GRACE_DEADLINE
// directly in a client component. Documented here so the var has a home. Set it
// in the Vercel project env (a redeploy is needed for a new value to take effect).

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

  // Pages from the previous site. Temporary (307) on purpose, so they can come back.
  async redirects() {
    return [
      ...["/pay", "/protocol", "/savings", "/rewards"].map((source) => ({ source, destination: "/personal", permanent: false })),
      { source: "/network", destination: "/#countries", permanent: false },
    ];
  },

  async headers() {
    return [
      {
        // Serve the self-hosted MediaPipe wasm with the correct MIME so streaming
        // compilation works under the global `X-Content-Type-Options: nosniff`
        // (the browser won't sniff — it trusts this Content-Type).
        source: "/mediapipe/wasm/:path*.wasm",
        headers: [{ key: "Content-Type", value: "application/wasm" }],
      },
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