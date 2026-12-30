import Head from "next/head";
import { useRouter } from "next/router";
import { BING_VERIFICATION, GOOGLE_VERIFICATION, OG_IMAGE, SITE_NAME, absolute, homeJsonLd, isPrivatePath, pageFor } from "../lib/seo";

/**
 * The tags search engines and link previews read. Rendered once for every page by pages/_app.js: public pages take their title and
 * description from lib/seo-pages.json; the signed-in areas and error pages are marked "noindex". A page can still add its own <Head>.
 */
export default function Seo() {
  const { pathname: route, asPath } = useRouter();
  const pathname = route.includes("[") ? asPath.split(/[?#]/)[0].replace(/\/$/, "") || "/" : route;      // a feature page: its real address
  if (isPrivatePath(pathname)) return (
    <Head>
      <title>{SITE_NAME}</title>
      <meta name="robots" content="noindex, nofollow" key="robots" />
    </Head>
  );
  const p = pageFor(pathname);
  const title = p?.title || SITE_NAME, description = p?.description || "Project management, tenders, BOQ extraction and material sourcing for construction companies.";
  const url = absolute(pathname), home = pathname === "/";
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} key="description" />
      <meta name="robots" content="index, follow, max-image-preview:large" key="robots" />
      <link rel="canonical" href={url} key="canonical" />
      <meta property="og:type" content="website" key="og:type" />
      <meta property="og:site_name" content={SITE_NAME} key="og:site_name" />
      <meta property="og:title" content={title} key="og:title" />
      <meta property="og:description" content={description} key="og:description" />
      <meta property="og:url" content={url} key="og:url" />
      <meta property="og:image" content={OG_IMAGE} key="og:image" />
      <meta property="og:image:width" content="1200" key="og:image:width" />
      <meta property="og:image:height" content="630" key="og:image:height" />
      <meta property="og:image:alt" content="Buildsuite360: projects, tenders, BOQ and subcontracts for construction companies" key="og:image:alt" />
      <meta name="twitter:card" content="summary_large_image" key="twitter:card" />
      <meta name="twitter:title" content={title} key="twitter:title" />
      <meta name="twitter:description" content={description} key="twitter:description" />
      <meta name="twitter:image" content={OG_IMAGE} key="twitter:image" />
      {GOOGLE_VERIFICATION && <meta name="google-site-verification" content={GOOGLE_VERIFICATION} key="gsv" />}
      {BING_VERIFICATION && <meta name="msvalidate.01" content={BING_VERIFICATION} key="bsv" />}
      {home && <script type="application/ld+json" key="ld" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd()).replace(/</g, "\\u003c") }} />}
    </Head>
  );
}
