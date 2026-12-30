import "@/styles/globals.css";
import Head from "next/head";
import { useEffect } from "react";
import { useRouter } from "next/router";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import CookieNotice from "../components/CookieNotice";
import { PRODUCT } from "../lib/pm";
import { startAnalytics } from "../lib/analytics";
import { installErrorReporting } from "../lib/errorReport";

export default function App({ Component, pageProps }) {
  const router = useRouter();
  // Our own crash reports (to our server only), and the outside analytics tools: each loads only after the visitor agrees (lib/analytics.js).
  useEffect(() => { const stopErrors = installErrorReporting(), stop = startAnalytics(router); return () => { stopErrors(); stop(); }; }, []);      // eslint-disable-line react-hooks/exhaustive-deps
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
