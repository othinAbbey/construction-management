import { API } from "./pm";

/**
 * Tells our OWN server when a page crashes, so we hear about bugs before clients do. It sends the error text, the top of the stack and the
 * page's shape (/pm/projects/:id), and nothing about the person. The server scrubs it again (emails, tokens, numbers, query strings) before
 * saving. It goes to no outside company, so it needs no consent. At most 5 reports per page load, each kind once.
 */
let sent = 0;
const seen = new Set();

export function reportError(kind, err) {
  try {
    if (sent >= 5) return;
    const message = String(err?.message || err || "").slice(0, 300);
    if (!message || seen.has(kind + message)) return;
    seen.add(kind + message); sent++;
    fetch(`${API}/api/client-errors`, { method: "POST", keepalive: true, headers: { "content-type": "text/plain" },
      body: JSON.stringify({ kind, message, stack: String(err?.stack || "").slice(0, 1500), path: window.location.pathname }) }).catch(() => {});
  } catch { /* reporting must never cause a crash of its own */ }
}

export function installErrorReporting() {
  const onError = (e) => { if (e.filename && !e.filename.startsWith(window.location.origin)) return; reportError("error", e.error || e.message); };      // not other people's scripts
  const onReject = (e) => reportError("promise", e.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onReject);
  return () => { window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onReject); };
}
