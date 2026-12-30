import Link from "next/link";
import { useEffect, useState } from "react";
import { OPTIONAL_CATEGORIES, hasConsent, hasDecided, setConsent } from "../lib/consent";
import { toolsIn } from "../lib/analytics";

const KEY = "bs_cookie_notice_v1";
const TITLE = { analytics: "Visit statistics" };

/**
 * Tells people what is stored in their browser and, when an optional tool is switched on (lib/analytics.js), asks first. "Accept all" and
 * "Essential only" are equal buttons; nothing optional runs until a person chooses. With no optional tool configured it is the plain
 * "essential storage only" notice. It can be reopened from the footer ("Cookie settings").
 */
export default function CookieNotice() {
  const [show, setShow] = useState(false), [panel, setPanel] = useState(false), [pick, setPick] = useState({});
  const cats = OPTIONAL_CATEGORIES.filter((c) => toolsIn(c).length);
  useEffect(() => {
    try { if (!window.localStorage.getItem(KEY) || (cats.length && !hasDecided())) setShow(true); } catch { setShow(true); }
    const open = () => { setPick(Object.fromEntries(cats.map((c) => [c, hasConsent(c)]))); setPanel(false); setShow(true); };
    window.addEventListener("bs:cookie-settings", open);
    return () => window.removeEventListener("bs:cookie-settings", open);
  }, []);                                                                       // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;

  const done = (choice) => {
    for (const c of cats) setConsent(c, choice[c] === true);                    // an explicit "no" is recorded too
    try { window.localStorage.setItem(KEY, JSON.stringify({ seen: new Date().toISOString() })); } catch { /* blocked: it will show again */ }
    setShow(false);
  };
  const all = (v) => done(Object.fromEntries(cats.map((c) => [c, v])));
  const btn = "rounded-md px-4 py-2 font-semibold";

  if (!cats.length) return (
    <div role="region" aria-label="Cookies and storage" className="fixed inset-x-0 bottom-0 z-[2500] border-t border-gray-300 bg-white p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 text-sm text-gray-800">
        <p className="min-w-[16rem] flex-1">
          <b>We use only essential storage.</b> It keeps you signed in, remembers your choices and lets the phone app work offline. We do not use advertising or tracking cookies.{" "}
          <Link href="/legal/cookies" className="underline">See exactly what is stored</Link>.
        </p>
        <button onClick={() => done({})} className={`${btn} bg-gray-900 text-white hover:bg-gray-700`}>OK, got it</button>
      </div>
    </div>
  );

  return (
    <div role="dialog" aria-label="Cookies and storage" className="fixed inset-x-0 bottom-0 z-[2500] max-h-[85vh] overflow-y-auto border-t border-gray-300 bg-white p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] print:hidden">
      <div className="mx-auto max-w-5xl space-y-3 text-sm text-gray-800">
        <p>
          <b>Your choice.</b> We always keep what the service needs to work (your sign-in, your settings, offline storage for the phone app). With your permission we would also use the tools below.
          Nothing optional runs until you choose, and you can change your mind any time from <b>Cookie settings</b> in the footer.{" "}
          <Link href="/legal/cookies" className="underline">Details</Link>
        </p>
        {panel && (
          <div className="space-y-2">
            {cats.map((c) => (
              <label key={c} className="flex items-start gap-3 rounded-lg border p-3">
                <input type="checkbox" checked={!!pick[c]} onChange={(e) => setPick({ ...pick, [c]: e.target.checked })} className="mt-1" />
                <span><b>{TITLE[c]}</b><br /><span className="text-gray-600">{toolsIn(c).map((t) => `${t.name} (${t.company}) ${t.what}`).join("; ")}.</span></span>
              </label>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => all(true)} className={`${btn} bg-gray-900 text-white hover:bg-gray-700`}>Accept all</button>
          <button onClick={() => all(false)} className={`${btn} bg-gray-900 text-white hover:bg-gray-700`}>Essential only</button>
          {panel
            ? <button onClick={() => done(pick)} className={`${btn} border border-gray-400 hover:bg-gray-50`}>Save my choices</button>
            : <button onClick={() => { setPick(Object.fromEntries(cats.map((c) => [c, hasConsent(c)]))); setPanel(true); }} className={`${btn} border border-gray-400 hover:bg-gray-50`}>Choose</button>}
        </div>
      </div>
    </div>
  );
}
