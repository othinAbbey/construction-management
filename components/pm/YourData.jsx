import { useState } from "react";
import posthog from "posthog-js";
import { Btn, Field, Panel } from "./ui";
import { api, downloadFile, signOut, when } from "../../lib/pm";
import { useLegal } from "../../lib/legal";

/**
 * A person's rights over their own data, in one place: see what they agreed to, download everything held about them, and delete their account.
 * Deleting needs the password and the word DELETE, signs the person out everywhere, and is undone by signing in again within the grace period.
 */
export default function YourData({ me }) {
  const { retention } = useLegal();
  const [busy, setBusy] = useState(""), [err, setErr] = useState("");
  const [pw, setPw] = useState(""), [confirmWord, setConfirmWord] = useState("");

  async function download() {
    setBusy("dl"); setErr("");
    try { await downloadFile({ name: "buildsuite360-my-data.json" }, "/api/me/export"); } catch (e) { setErr(e.message); } finally { setBusy(""); }
  }
  async function remove(e) {
    e.preventDefault(); setBusy("del"); setErr("");
    try {
      const r = await api("/api/me/delete", { method: "POST", body: { password: pw, confirm: confirmWord } });
      posthog.capture("account_deletion_requested");
      try { sessionStorage.setItem("bs_flash", `Your account is scheduled for deletion on ${r.delete_on.slice(0, 10)}. Sign in again before then to cancel.`); } catch { /* fine */ }
      signOut();
    } catch (x) { setErr(x.message); setBusy(""); }
  }
  return (
    <Panel title="Your data and your account">
      <div className="space-y-5 text-sm">
        {me.legal?.accepted_terms_version && <p className="text-gray-600">You accepted the Terms of Service and the Privacy Policy (version {me.legal.accepted_terms_version}) on {when(me.legal.accepted_at)}. <a href="/legal/terms" target="_blank" rel="noreferrer" className="underline">Terms</a> · <a href="/legal/privacy" target="_blank" rel="noreferrer" className="underline">Privacy</a> · <a href="/legal/cookies" target="_blank" rel="noreferrer" className="underline">Cookies</a></p>}
        {err && <div className="rounded border border-red-200 bg-red-50 p-2 text-red-700">{err}</div>}

        <div>
          <div className="font-semibold text-gray-800">Download my data</div>
          <p className="mt-0.5 text-gray-600">A file with everything we hold about you: your profile and choices, what you agreed to, your reminders, chats and activity, and the records you created. Your company&apos;s other data belongs to your company.</p>
          <div className="mt-2"><Btn type="button" kind="secondary" disabled={!!busy} onClick={download}>{busy === "dl" ? "Preparing..." : "Download my data"}</Btn></div>
        </div>

        <details className="rounded-lg border border-red-200">
          <summary className="cursor-pointer p-3 font-semibold text-red-800">Delete my account</summary>
          <form onSubmit={remove} className="space-y-3 border-t border-red-200 p-3">
            <ul className="list-disc space-y-1 pl-5 text-gray-700">
              <li>You will be signed out everywhere, and your account is deleted for good after <b>{retention.deletion_grace_days} days</b>. <b>Sign in again before then and the deletion is cancelled.</b></li>
              <li><b>If you are the only person in your company,</b> your company&apos;s whole workspace is deleted with you: its projects, tenders, files and everything else.</li>
              <li>Otherwise only your account and personal records are deleted. What you added to the company stays with it, without your name. If you are the only administrator, make someone else an administrator first.</li>
              <li>This cannot be undone once the {retention.deletion_grace_days} days are over. Download your data first if you want a copy.</li>
            </ul>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Your password" type="password" required value={pw} onChange={setPw} autoComplete="current-password" />
              <Field label="Type DELETE to confirm" required value={confirmWord} onChange={setConfirmWord} autoComplete="off" />
            </div>
            <button disabled={!!busy || confirmWord.trim().toUpperCase() !== "DELETE" || !pw} className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50">{busy === "del" ? "Deleting..." : "Delete my account"}</button>
          </form>
        </details>
      </div>
    </Panel>
  );
}
