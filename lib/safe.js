/** Links that come from data (tender notices, social posts) must be secure (https) web addresses. `javascript:` and `data:` links would run code when clicked. */
export function safeHref(u) {
  try {
    const x = new URL(String(u || "").trim());
    return x.protocol === "https:" ? x.href : undefined;
  } catch { return undefined; }
}

/** Where to go after sign-in: only a path on this site. Anything else ("//evil.com", "/\\evil.com", "https://...") falls back to the default. */
export function safeNext(next, fallback = "/pm") {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  for (const ch of next) if (ch.charCodeAt(0) < 32) return fallback;
  return next;
}
