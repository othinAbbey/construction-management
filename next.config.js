/** @type {import('next').NextConfig} */
const API = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8100").replace(/\/+$/, "");
const prod = process.env.NODE_ENV === "production";
// Outside analytics tools (lib/analytics.js): each is allowed to load and send ONLY if its setting is present, and only its own addresses.
const has = (v) => !!(v && String(v).trim());
const tool = { script: [], connect: [] };
if (has(process.env.NEXT_PUBLIC_GA_ID)) { tool.script.push("https://www.googletagmanager.com"); tool.connect.push("https://www.googletagmanager.com", "https://*.google-analytics.com", "https://*.analytics.google.com"); }
if (has(process.env.NEXT_PUBLIC_POSTHOG_KEY)) {
  const host = String(process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com").trim().replace(/\/+$/, "");
  if (/^https:\/\/[a-z0-9.-]+(:\d{2,5})?$/i.test(host)) { tool.script.push(host.replace(".i.posthog.com", "-assets.i.posthog.com")); tool.connect.push(host); }
}

const nextConfig = {
  poweredByHeader: false,                 // no "X-Powered-By: Next.js" when the site is run with `next start`
  productionBrowserSourceMaps: false,     // the original source code is not shipped to browsers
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
          "default-src 'self'", `script-src 'self' 'unsafe-inline'${prod ? "" : " 'unsafe-eval'"}${tool.script.length ? ` ${tool.script.join(" ")}` : ""}`, "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https:", "media-src 'self' blob: data: https:", "font-src 'self' data:",
          `connect-src 'self' ${API}${tool.connect.length ? ` ${tool.connect.join(" ")}` : ""}`,
          "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", ...(prod && API.startsWith("https://") ? ["upgrade-insecure-requests"] : [])    // only when the API is on https: a local test API on http must keep working,
        ].join("; ") },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
      ] },
      // Search engines are told, in the response itself, never to list the signed-in app or project pages.
      { source: "/pm/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/projects/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // The signed-in screens hold no data themselves (it comes from the API after sign-in), but they are never stored by shared caches or kept by the browser.
      { source: "/pm/:path*", headers: [{ key: "Cache-Control", value: "private, no-cache, no-store, max-age=0, must-revalidate" }] },
      // Build files have a hash in their name and never change: cache them for a year.
      { source: "/_next/static/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

module.exports = nextConfig;
