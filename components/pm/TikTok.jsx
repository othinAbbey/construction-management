import { useEffect, useState } from "react";
import { Btn } from "./ui";
import { api, sendFile, useApi, when } from "../../lib/pm";

const STATE = { uploading: "Sending...", processing: "TikTok is processing it", in_inbox: "In your TikTok inbox: open the TikTok app to finish and post", published: "Posted", failed: "Failed" };

/** What the page needs to know about TikTok: set up on the server, connected, and the latest sends. Tokens and keys never reach the browser. */
export function useTikTok() {
  const { data, error, reload } = useApi("/api/social/tiktok");
  const [note, setNote] = useState("");
  // TikTok sends the browser back to this page with ?tiktok=connected (or error)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search), r = q.get("tiktok");
    if (!r) return;
    setNote(r === "connected" ? "TikTok is connected." : "TikTok was not connected. Try again, and allow the app to send videos to your inbox.");
    q.delete("tiktok"); const rest = q.toString();
    window.history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : ""));
    reload();
  }, []);                                                                       // eslint-disable-line react-hooks/exhaustive-deps
  return { status: data, error, reload, note };
}

/**
 * Sends a finished video to the team's TikTok inbox as a DRAFT, then waits a little for TikTok to confirm it. Nobody is posted to:
 * a person opens the TikTok app, adds the caption and presses Post.
 */
export async function sendToTikTok(blob, name, postId) {
  const q = new URLSearchParams({ name }); if (postId) q.set("post", postId);
  let u = await sendFile(`/api/social/tiktok/drafts?${q}`, blob, { explain: true });
  for (let i = 0; i < 6 && u.status === "processing"; i++) {
    await new Promise((r) => setTimeout(r, 2500));
    try { u = await api(`/api/social/tiktok/drafts/${u.id}`); } catch { break; }
  }
  return u;
}

export const tiktokResult = (u) => u.status === "failed" ? `TikTok could not take the video${u.fail_reason ? `: ${u.fail_reason}` : ""}.`
  : u.status === "processing" ? "Sent. TikTok is still processing it: it will appear in your TikTok inbox shortly."
  : "Sent. Open the TikTok app, go to your inbox, add the caption (use Copy caption) and press Post.";

/** Connect / disconnect the team's TikTok account, and the latest videos sent. */
export function TikTokPanel({ tt }) {
  const [busy, setBusy] = useState(""), [err, setErr] = useState("");
  const s = tt.status;
  if (!s) return null;
  async function connect() {
    setErr(""); setBusy("connect");
    try { const r = await api("/api/social/tiktok/connect", { method: "POST" }); window.location.href = r.url; }
    catch (e) { setErr(e.message); setBusy(""); }
  }
  async function disconnect() {
    if (!confirm("Disconnect TikTok? Videos can no longer be sent until you connect again.")) return;
    setErr(""); setBusy("disconnect");
    try { await api("/api/social/tiktok/disconnect", { method: "POST" }); await tt.reload(); } catch (e) { setErr(e.message); } finally { setBusy(""); }
  }
  return (
    <div className="bg-white border rounded-xl p-4 space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">TikTok</h2>
        {!s.configured ? <span className="text-sm text-gray-600">Not set up on the server yet. The owner needs to add the TikTok app keys; the steps are in docs/API.md.</span>
          : s.connected ? <span className="text-sm text-green-800 bg-green-50 rounded-full px-2.5 py-0.5 font-semibold">Connected: {s.account.name}</span>
          : <span className="text-sm text-gray-600">Not connected.</span>}
        {s.configured && !s.connected && <Btn disabled={!!busy} onClick={connect}>{busy === "connect" ? "Opening TikTok..." : "Connect TikTok"}</Btn>}
        {s.connected && s.account.expired && <Btn disabled={!!busy} onClick={connect}>Connect again</Btn>}
        {s.connected && <Btn kind="secondary" disabled={!!busy} onClick={disconnect}>{busy === "disconnect" ? "Disconnecting..." : "Disconnect"}</Btn>}
      </div>
      <p className="text-xs text-gray-600">Once connected, <b>Send to TikTok</b> puts a finished video in that account&apos;s TikTok inbox as a draft. Buildsuite360 never posts by itself: open the TikTok app, add the caption and press Post.</p>
      {(err || tt.note) && <div className={`text-sm rounded-lg p-2 ${err ? "text-red-700 bg-red-50" : "text-green-800 bg-green-50"}`}>{err || tt.note}</div>}
      {s.uploads?.length > 0 && (
        <details className="text-sm"><summary className="cursor-pointer text-gray-700">Latest videos sent ({s.uploads.length})</summary>
          <ul className="mt-1 space-y-0.5 text-gray-700">{s.uploads.map((u) => <li key={u.id}>{when(u.created)} · {u.filename} · {STATE[u.status] || u.status}{u.fail_reason ? ` (${u.fail_reason})` : ""}</li>)}</ul>
        </details>
      )}
    </div>
  );
}
