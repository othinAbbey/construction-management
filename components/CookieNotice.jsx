import Link from "next/link";
import { useEffect, useState } from "react";
import posthog from "posthog-js";
import { setConsent } from "../lib/consent";
import { getUser } from "../lib/pm";
import { initPostHog } from "../lib/posthog";

const KEY = "bs_cookie_notice_v2";

/**
 * A short, honest notice: essential storage is always used, analytics only if the person allows it (see /legal/cookies). It is shown once,
 * and can be opened again from the footer ("Cookie settings") to change the choice. Anything else non-essential needs its own opt-in
 * (lib/consent.js) and this notice must change.
 */
export default function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (!window.localStorage.getItem(KEY)) setShow(true); } catch { setShow(true); }
    const open = () => setShow(true);
    window.addEventListener("bs:cookie-settings", open);
    return () => window.removeEventListener("bs:cookie-settings", open);
  }, []);
  if (!show) return null;
  const choose = (analytics) => {
    setConsent("analytics", analytics);
    if (analytics) initPostHog(getUser());
    else if (posthog.__loaded) posthog.opt_out_capturing();
    try { window.localStorage.setItem(KEY, JSON.stringify({ seen: new Date().toISOString() })); } catch { /* blocked: it will show again */ }
    setShow(false);
  };
  return (
    <div role="region" aria-label="Cookies and storage" className="fixed inset-x-0 bottom-0 z-[2500] border-t border-gray-300 bg-white p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 text-sm text-gray-800">
        <p className="min-w-[16rem] flex-1">
          <b>Essential storage keeps the site working.</b> It keeps you signed in, remembers your choices and lets the phone app work offline. If you allow analytics, we also use PostHog to see how the site is used. We do not use advertising cookies.{" "}
          <Link href="/legal/cookies" className="underline">See exactly what is stored</Link>.
        </p>
        <button onClick={() => choose(false)} className="rounded-md bg-gray-900 px-4 py-2 font-semibold text-white hover:bg-gray-700">Essential only</button>
        <button onClick={() => choose(true)} className="rounded-md bg-gray-900 px-4 py-2 font-semibold text-white hover:bg-gray-700">Allow analytics</button>
      </div>
    </div>
  );
}
