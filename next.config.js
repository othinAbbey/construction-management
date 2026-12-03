/** @type {import('next').NextConfig} */
const nextConfig = {
  // Browser-side protections on every page: no framing (clickjacking), no content-type sniffing, less referrer leakage,
  // and no camera/microphone (location stays allowed: the site picker uses it).
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
    ] }];
  },
};

module.exports = nextConfig
