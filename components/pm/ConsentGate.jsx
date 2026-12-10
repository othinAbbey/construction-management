import Link from "next/link";
import { useState } from "react";
import { api, signOut } from "../../lib/pm";
import { useLegal, longDate } from "../../lib/legal";

/**
 * Shown over everything when a person has not yet accepted the CURRENT Terms of Service and Privacy Policy (people who signed up before
 * these existed, people an administrator added, and everyone again when a version changes). The server refuses everything else until
 * they accept, so this is not just a screen: see needsAcceptance in the API. They can always sign out.
 */
export default function ConsentGate({ user }) {
  const legal = useLegal();
  const [terms, setTerms] = useState(false), [age, setAge] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const first = !user.legal?.accepted_terms_version;
  async function accept(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await api("/api/me/consent", { method: "POST", body: { accept_terms: true, confirm_age: true } }); window.location.reload(); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="consent-title" className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/60 p-4">
      <form onSubmit={accept} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
        <div>
          <h2 id="consent-title" className="text-xl font-bold text-gray-900">{first ? "Before you continue" : "We have updated our terms"}</h2>
          <p className="mt-1 text-sm text-gray-600">{first ? "Please read and accept our Terms of Service and Privacy Policy to use Buildsuite360." : `Our Terms of Service and Privacy Policy changed (version ${longDate(legal.terms_version)}). Please read them and accept to carry on.`}</p>
        </div>
        {err && <div className="rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">{err}</div>}
        <label className="flex items-start gap-2 text-sm text-gray-800">
          <input type="checkbox" className="mt-1" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>I have read and agree to the <Link href="/legal/terms" target="_blank" className="font-medium underline">Terms of Service</Link> and the <Link href="/legal/privacy" target="_blank" className="font-medium underline">Privacy Policy</Link>.</span>
        </label>
        <label className="flex items-start gap-2 text-sm text-gray-800">
          <input type="checkbox" className="mt-1" checked={age} onChange={(e) => setAge(e.target.checked)} />
          <span>I am {legal.min_age} or older.</span>
        </label>
        <button disabled={busy || !terms || !age} className="w-full rounded-md bg-yellow-500 py-2.5 font-semibold text-black hover:bg-yellow-400 disabled:opacity-50">{busy ? "Please wait..." : "Accept and continue"}</button>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <button type="button" onClick={signOut} className="underline">Sign out instead</button>
          <span>You can download or delete your data any time under Team &amp; Security.</span>
        </div>
      </form>
    </div>
  );
}
