import basePages from "./seo-pages.json";
import features from "./features.json";
import guides from "./tender-guides.json";

/** The fixed pages plus one page per feature (lib/features.json). The sitemap script builds the same list. */
export const FEATURE_PAGES = features.map((f) => ({ path: `/features/${f.slug}`, title: f.title, description: f.description }));
export const GUIDE_PAGES = guides.map((g) => ({ path: `/${g.slug}`, title: g.title, description: g.description }));
const pages = [...basePages, ...FEATURE_PAGES, ...GUIDE_PAGES];

/**
 * Search-engine basics in one place. The page list (titles, descriptions, sitemap entries) is lib/seo-pages.json: the sitemap and
 * robots.txt are generated from it at build time (scripts/seo.js), so they can never disagree with the pages.
 * Settings: NEXT_PUBLIC_SITE_URL (the one address the site should be known by, default https://buildsuite360.org),
 * NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION and NEXT_PUBLIC_BING_SITE_VERIFICATION (the codes the search consoles give you).
 */
const clean = (v, re, d = "") => (v && re.test(String(v).trim()) ? String(v).trim() : d);
export const SITE_URL = clean(process.env.NEXT_PUBLIC_SITE_URL, /^https:\/\/[a-z0-9.-]+$/i, "https://buildsuite360.org");
export const SITE_NAME = "Buildsuite360";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;
export const GOOGLE_VERIFICATION = clean(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION, /^[\w-]{20,100}$/);
export const BING_VERIFICATION = clean(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION, /^[A-Fa-f0-9]{32}$/);

export const pageFor = (path) => pages.find((p) => p.path === path) || null;
export const absolute = (path) => `${SITE_URL}${path}`;
/** Signed-in areas and error pages: never for a search engine's index. */
export const isPrivatePath = (p) => /^\/(pm|projects)(\/|$)/.test(p) || p === "/404" || p === "/500" || p === "/_error";

/** Who we are, for search engines (shown on the home page). Only facts we state elsewhere on the site. */
export const homeJsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE_NAME, alternateName: ["Buildsuite 360", "BuildSuite360"], url: SITE_URL, logo: `${SITE_URL}/site-icon-512.png`, areaServed: "Uganda" },
    { "@type": "WebSite", "@id": `${SITE_URL}/#site`, name: SITE_NAME, alternateName: ["Buildsuite 360", "Buildsuite360 Uganda"], url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` }, inLanguage: "en" },
    { "@type": "SoftwareApplication", name: SITE_NAME, applicationCategory: "BusinessApplication", operatingSystem: "Web, Android, iOS", url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` },
      description: "Project management, tenders, BOQ extraction, material sourcing and subcontracts for construction companies." },
  ],
});
