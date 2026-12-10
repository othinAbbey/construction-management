import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "bs_cookie_notice_v1";

/**
 * A short, honest notice: the site keeps only what it needs to work in your browser (see /legal/cookies). It is shown once, and can be
 * opened again from the footer ("Cookie settings"). There are no optional categories to switch on today, so there is nothing to
 * decline; if analytics or anything else non-essential is ever added it needs a real opt-in (lib/consent.js) and this notice must change.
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
  const ok = () => { try { window.localStorage.setItem(KEY, JSON.stringify({ seen: new Date().toISOString() })); } catch { /* blocked: it will show again */ } setShow(false); };
  return (
    <div role="region" aria-label="Cookies and storage" className="fixed inset-x-0 bottom-0 z-[2500] border-t border-gray-300 bg-white p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 text-sm text-gray-800">
        <p className="min-w-[16rem] flex-1">
          <b>We use only essential storage.</b> It keeps you signed in, remembers your choices and lets the phone app work offline. We do not use advertising or tracking cookies.{" "}
          <Link href="/legal/cookies" className="underline">See exactly what is stored</Link>.
        </p>
        <button onClick={ok} className="rounded-md bg-gray-900 px-4 py-2 font-semibold text-white hover:bg-gray-700">OK, got it</button>
      </div>
    </div>
  );
}
