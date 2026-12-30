/** @type {import('next').NextConfig} */
const API = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8100").replace(/\/+$/, "");
const prod = process.env.NODE_ENV === "production";
// PostHog ingestion and assets hosts, for the same-origin proxy below. Empty when analytics is not configured.
const POSTHOG = (process.env.NEXT_PUBLIC_POSTHOG_HOST || "").trim().replace(/\/+$/, "");
const POSTHOG_ASSETS = POSTHOG.replace(".i.posthog.com", "-assets.i.posthog.com");

const nextConfig = {
  poweredByHeader: false,                 // no "X-Powered-By: Next.js" when the site is run with `next start`
  productionBrowserSourceMaps: false,     // the original source code is not shipped to browsers
  skipTrailingSlashRedirect: true,        // PostHog API paths end in a slash
  // PostHog is reached through this site's own address, so script-src and connect-src stay 'self'.
  async rewrites() {
    if (!POSTHOG.startsWith("https://")) return [];
    return [
      { source: "/ph-bs360/static/:path*", destination: `${POSTHOG_ASSETS}/static/:path*` },
      { source: "/ph-bs360/array/:path*", destination: `${POSTHOG_ASSETS}/array/:path*` },
      { source: "/ph-bs360/:path*", destination: `${POSTHOG}/:path*` },
    ];
  },
  // Browser-side protections on every page: no framing (clickjacking), no content-type sniffing, less referrer leakage,
  // HTTPS only, and no camera/microphone (location stays allowed: the site picker uses it).
  async headers() {
    return [
      { source: "/:path*", headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
        { key: "Content-Security-Policy", value: [
          "default-src 'self'", `script-src 'self' 'unsafe-inline'${prod ? "" : " 'unsafe-eval'"}`, "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https:", "media-src 'self' blob: data: https:", "font-src 'self' data:",
          "worker-src 'self' blob:",     // PostHog session replay runs a blob: worker
          `connect-src 'self' ${API}`,
          "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", ...(prod && API.startsWith("https://") ? ["upgrade-insecure-requests"] : [])    // only when the API is on https: a local test API on http must keep working,
        ].join("; ") },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
      ] },
      // The signed-in screens hold no data themselves (it comes from the API after sign-in), but they are never stored by shared caches or kept by the browser.
      { source: "/pm/:path*", headers: [{ key: "Cache-Control", value: "private, no-cache, no-store, max-age=0, must-revalidate" }] },
      // Build files have a hash in their name and never change: cache them for a year.
      { source: "/_next/static/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

module.exports = nextConfig;
