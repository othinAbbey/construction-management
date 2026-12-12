/** @type {import('next').NextConfig} */
const nextConfig = {
  // Browser-side protections on every page: no framing (clickjacking), no content-type sniffing, less referrer leakage,
  // and no camera/microphone (location stays allowed: the site picker uses it).
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Content-Security-Policy", value: [
        "default-src 'self'", "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"), "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:", "media-src 'self' blob: data: https:", "font-src 'self' data:",
        `connect-src 'self' ${(process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8100").replace(/\/+$/, "")}`,
        "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
      ].join("; ") },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
    ] }];
  },
};

module.exports = nextConfig
