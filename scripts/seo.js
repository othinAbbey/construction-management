/* Writes public/robots.txt and public/sitemap.xml from lib/seo-pages.json (runs before every build: "prebuild" in package.json). */
const fs = require("fs"), path = require("path");
const site = /^https:\/\/[a-z0-9.-]+$/i.test(process.env.NEXT_PUBLIC_SITE_URL || "") ? process.env.NEXT_PUBLIC_SITE_URL : "https://buildsuite360.org";
const base = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lib", "seo-pages.json"), "utf8"));
const features = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lib", "features.json"), "utf8"));
const guides = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "lib", "tender-guides.json"), "utf8"));
// Every feature has its own page (/features/<slug>), listed after the fixed pages.
const pages = [...base, ...features.map((f) => ({ path: `/features/${f.slug}`, priority: 0.8, changefreq: "monthly" })), ...guides.map((g) => ({ path: `/${g.slug}`, priority: g.slug === "tenders-today" ? 0.8 : 0.9, changefreq: "monthly" }))];
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) =>
  `  <url><loc>${esc(site + p.path)}</loc><changefreq>${p.changefreq}</changefreq><priority>${p.priority.toFixed(1)}</priority></url>`).join("\n")}\n</urlset>\n`;
// The signed-in app and the project pages are private; everything else may be crawled.
const robots = `User-agent: *\nAllow: /\nDisallow: /pm/\nDisallow: /projects/\n\nSitemap: ${site}/sitemap.xml\n`;
fs.writeFileSync(path.join(__dirname, "..", "public", "sitemap.xml"), xml);
fs.writeFileSync(path.join(__dirname, "..", "public", "robots.txt"), robots);
console.log(`seo: wrote sitemap.xml (${pages.length} pages) and robots.txt for ${site}`);
