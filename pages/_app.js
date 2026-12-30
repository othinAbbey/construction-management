import "@/styles/globals.css";
import Head from "next/head";
import { useRouter } from "next/router";
import PostHogErrorBoundary from "../components/PostHogErrorBoundary";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import CookieNotice from "../components/CookieNotice";
import { PRODUCT, getUser } from "../lib/pm";
import { initPostHog } from "../lib/posthog";

// Runs once in the browser, before any page effects. Does nothing until analytics has been allowed.
initPostHog(getUser());

export default function App(props) {
  const { asPath } = useRouter();
  return (
    <PostHogErrorBoundary resetKey={asPath}>
      <Layout {...props} />
    </PostHogErrorBoundary>
  );
}

function Layout({ Component, pageProps }) {
  return (
    <div className="flex flex-col min-h-screen overflow-x-hidden bg-gray-50 text-gray-800">
      <Head>
        <title>{PRODUCT}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="description" content="Project management, BOQ extraction and material sourcing for construction companies." />
        <link rel="icon" href="/favicon.ico" />
        {/* Installable on a phone home screen (iPhone: Share, Add to Home Screen). The Site Updates page replaces the manifest with its own (same key). */}
        <link rel="manifest" href="/app.webmanifest" key="manifest" />
        <meta name="theme-color" content="#EAB308" key="theme-color" />
        <link rel="apple-touch-icon" href="/site-icon-512.png" key="apple-touch-icon" />
        <meta name="apple-mobile-web-app-capable" content="yes" key="apple-capable" />
        <meta name="apple-mobile-web-app-title" content="Buildsuite360" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </Head>
      {!Component.bare && <SiteNav />}
      <main className="flex-1"><Component {...pageProps} /></main>
      {!Component.bare && <SiteFooter />}
      <CookieNotice />
    </div>
  );
}
