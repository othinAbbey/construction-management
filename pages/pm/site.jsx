import Head from "next/head";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, can, getToken, getUser, sendFile } from "../../lib/pm";
import { newId, queueAdd, queueAll, queuePatch, queueRemove, shrinkPhoto, syncQueue } from "../../lib/siteQueue";

/**
 * Site Updates: a deliberately simple phone page for the site team. Three jobs (a daily log, an issue, progress photos), big
 * buttons, and it works with no signal: everything is saved on the phone first and sent when a connection returns.
 * It can be installed to the home screen (see public/site.webmanifest) and opens offline (public/site-sw.js).
 */
const LAST_PROJECT = "site_project", PROJECTS = "site_projects";
const ls = (fn, fallback = null) => { try { return fn(window.localStorage); } catch { return fallback; } };
const today = () => new Date().toISOString().slice(0, 10);
const inputCls = "mt-1 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-yellow-400";
const bigBtn = "w-full rounded-xl bg-yellow-500 px-4 py-4 text-base font-bold text-black active:bg-yellow-400 disabled:opacity-50";
const KIND = { log: "Daily log", issue: "Issue", cost: "Expense", photo: "Photo" };
const COST_CATEGORIES = ["Materials", "Labour", "Equipment", "Subcontractor", "Transport", "Permits", "Other"];   // the same list as Budget & Costs

function Field({ label, children }) { return <label className="block text-sm font-semibold text-gray-700">{label}{children}</label>; }

export default function Site() {
  const [online, setOnline] = useState(true);
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [project, setProject] = useState("");
  const [tab, setTab] = useState("log");
  const [queue, setQueue] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState(null);             // { kind: "ok" | "warn" | "err", text }
  const [expired, setExpired] = useState(false);
  const [installEvent, setInstallEvent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [photoCount, setPhotoCount] = useState(0);
  const photoInput = useRef(null);
  const [log, setLog] = useState({ date: today(), weather: "", workers: "", work: "", delays: "", safety: "" });
  const [issue, setIssue] = useState({ title: "", severity: "medium", detail: "" });
  const [caption, setCaption] = useState("");
  const [cost, setCost] = useState({ item: "", amount: "", category: "Materials", supplier: "", date: today() });
  const [receipt, setReceipt] = useState(null);
  const receiptInput = useRef(null), readInput = useRef(null);
  const [reading, setReading] = useState(false), [ai, setAi] = useState(null);      // ai: { filled: [fields the AI filled in], warnings: [...] }

  const refresh = useCallback(async () => { try { setQueue(await queueAll()); } catch { /* no storage in this browser: the page says so below */ } }, []);
  const sync = useCallback(async (quiet = false) => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    setSyncing(true);
    const r = await syncQueue().catch(() => ({ sent: 0, failed: 0, stopped: "busy" }));
    setSyncing(false); await refresh();
    if (r.stopped === "session") { setExpired(true); setMsg({ kind: "warn", text: "Your sign-in has expired. Your updates are kept on this phone: sign in again to send them." }); }
    else if (r.stopped === "terms") setMsg({ kind: "warn", text: "Please open the full app once to accept the updated Terms and Privacy Policy. Your updates are kept on this phone and will be sent after that." });
    else if (r.sent || r.failed) setMsg(r.failed ? { kind: "warn", text: `${r.sent} sent. ${r.failed} could not be sent: see Waiting.` } : { kind: "ok", text: `${r.sent} update${r.sent === 1 ? "" : "s"} sent.` });
    else if (!quiet && r.stopped === "offline") setMsg({ kind: "warn", text: "No connection yet. Your updates are safe on this phone." });
  }, [refresh]);

  useEffect(() => {
    if (!getToken()) { window.location.href = "/pm/login?next=/pm/site"; return undefined; }
    setUser(getUser()); setOnline(navigator.onLine);
    setProjects(ls((s) => JSON.parse(s.getItem(PROJECTS) || "[]"), [])); setProject(ls((s) => s.getItem(LAST_PROJECT)) || "");
    if (navigator.onLine) api("/api/projects").then((list) => { const slim = list.map((p) => ({ id: p.id, name: p.name })); setProjects(slim); ls((s) => s.setItem(PROJECTS, JSON.stringify(slim))); }).catch(() => {});
    refresh().then(() => sync(true));
    navigator.storage?.persist?.().catch(() => {});                                  // ask the phone not to clear our waiting updates to free space
    const up = () => { setOnline(true); sync(true); }, down = () => setOnline(false), install = (e) => { e.preventDefault(); setInstallEvent(e); };
    window.addEventListener("online", up); window.addEventListener("offline", down); window.addEventListener("beforeinstallprompt", install);
    const timer = setInterval(() => sync(true), 30000);
    // work with no signal: keep the page and its files on the phone
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/site-sw.js").then(() => navigator.serviceWorker.ready).then(async () => {
      const urls = ["/pm/site", ...performance.getEntriesByType("resource").map((r) => r.name).filter((n) => new URL(n).origin === location.origin && /\/_next\/static\//.test(n))];
      const c = await caches.open("site-v1"); await Promise.all(urls.map((u) => c.add(u).catch(() => {})));
    }).catch(() => {});
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); window.removeEventListener("beforeinstallprompt", install); clearInterval(timer); };
  }, [refresh, sync]);

  const canWrite = can(user, "projects:write") || user?.role === "admin";
  const waiting = queue.filter((q) => q.status !== "failed").length, failed = queue.filter((q) => q.status === "failed").length;
  const pickProject = (id) => { setProject(id); ls((s) => s.setItem(LAST_PROJECT, id)); };
  const need = () => { if (!project) { setMsg({ kind: "err", text: "Choose the project first." }); return false; } return true; };
  const saved = async (what) => {
    await refresh(); setMsg({ kind: "ok", text: online ? `${what} saved. Sending...` : `${what} saved on this phone. It will be sent when you have a connection.` });
    if (online) sync(true);
  };
  const fail = (e) => setMsg({ kind: "err", text: `Could not save on this phone (${e.message}). Free up some space and try again.` });

  async function saveLog(e) {
    e.preventDefault(); if (!need()) return;
    setBusy(true);
    try {
      const data = { project, date: log.date || today(), weather: log.weather, workers: log.workers === "" ? "" : Number(log.workers), work: log.work.trim(), delays: log.delays.trim(), safety: log.safety.trim() };
      await queueAdd({ id: newId("log"), kind: "log", data });
      setLog({ date: today(), weather: "", workers: "", work: "", delays: "", safety: "" }); await saved("Daily log");
    } catch (x) { fail(x); } finally { setBusy(false); }
  }
  async function saveIssue(e) {
    e.preventDefault(); if (!need()) return;
    setBusy(true);
    try {
      await queueAdd({ id: newId("issue"), kind: "issue", data: { project, title: issue.title.trim(), severity: issue.severity, detail: issue.detail.trim() } });
      setIssue({ title: "", severity: "medium", detail: "" }); await saved("Issue");
    } catch (x) { fail(x); } finally { setBusy(false); }
  }
  /** Photograph a receipt: the AI fills the form in (needs a connection); the person checks every field before saving. */
  async function readReceipt(file) {
    if (!file) return;
    if (!online) { setMsg({ kind: "warn", text: "Reading a receipt needs a connection. You can fill the expense in by hand and attach the photo." }); return; }
    setReading(true); setAi(null); setMsg(null);
    try {
      const small = await shrinkPhoto(file), photo = new File([small], file.name || "receipt.jpg", { type: small.type || file.type });
      const r = await sendFile(`/api/site/receipts${project ? `?project=${project}` : ""}`, photo, { explain: true });
      const x = r.receipt;
      setCost((c) => ({ ...c, item: x.item || c.item, amount: x.amount ?? c.amount, category: x.category || c.category, supplier: x.supplier || c.supplier, date: x.date || c.date }));
      setReceipt(photo);
      setAi({ filled: ["item", "amount", "category", "supplier", "date"].filter((k) => ({ item: x.item, amount: x.amount, category: x.category, supplier: x.supplier, date: x.date })[k]), warnings: r.warnings });
    } catch (e) { setMsg({ kind: "err", text: e.message }); } finally { setReading(false); if (readInput.current) readInput.current.value = ""; }
  }
  const edited = (k) => setAi((a) => (a ? { ...a, filled: a.filled.filter((f) => f !== k) } : a));      // a field the person changes is theirs now
  const aiField = (k) => (ai?.filled.includes(k) ? "ring-2 ring-amber-300 border-amber-400" : "");
  async function saveCost(e) {
    e.preventDefault(); if (!need()) return;
    const amount = Number(cost.amount);
    if (!(amount > 0)) { setMsg({ kind: "err", text: "Enter the amount spent (more than zero)." }); return; }
    setBusy(true);
    try {
      const item = cost.item.trim();
      await queueAdd({ id: newId("cost"), kind: "cost", data: { project, item, amount, category: cost.category, supplier: cost.supplier.trim(), date: cost.date || today() } });
      if (receipt) {       // the receipt goes with it, filed under the project's Invoices
        const blob = await shrinkPhoto(receipt);
        await queueAdd({ id: newId("photo"), kind: "photo", project, category: "Invoices", name: `receipt-${today()}-${Date.now().toString(36)}.${blob.type === "image/jpeg" ? "jpg" : (receipt.name.split(".").pop() || "jpg").toLowerCase()}`, note: `Receipt: ${item} (${amount.toLocaleString()})`, blob });
      }
      setCost({ ...cost, item: "", amount: "", supplier: "" }); setReceipt(null); setAi(null); if (receiptInput.current) receiptInput.current.value = "";
      await saved(receipt ? "Expense and receipt" : "Expense");
    } catch (x) { fail(x); } finally { setBusy(false); }
  }
  async function savePhotos(files) {
    if (!files.length || !need()) return;
    setBusy(true); setPhotoCount(0);
    try {
      let n = 0;
      for (const f of files) {
        const blob = await shrinkPhoto(f);
        await queueAdd({ id: newId("photo"), kind: "photo", project, name: `site-${today()}-${Date.now().toString(36)}${n}.${blob.type === "image/jpeg" ? "jpg" : (f.name.split(".").pop() || "jpg").toLowerCase()}`, note: caption.trim(), blob });
        n++; setPhotoCount(n);
      }
      setCaption(""); await saved(`${n} photo${n === 1 ? "" : "s"}`);
    } catch (x) { fail(x); } finally { setBusy(false); if (photoInput.current) photoInput.current.value = ""; }
  }

  const projectName = (id) => projects.find((p) => p.id === id)?.name || "project";
  const summary = (q) => (q.kind === "log" ? q.data.work : q.kind === "issue" ? q.data.title : q.kind === "cost" ? `${q.data.item} · ${Number(q.data.amount).toLocaleString()}` : q.note || q.name);
  const tabs = [["log", "Log"], ["issue", "Issue"], ["cost", "Expense"], ["photo", "Photos"], ["queue", `Waiting${queue.length ? ` (${queue.length})` : ""}`]];
  const tone = { ok: "bg-green-50 border-green-200 text-green-800", warn: "bg-amber-50 border-amber-200 text-amber-900", err: "bg-red-50 border-red-200 text-red-700" };

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-24 pt-4 space-y-4">
      <Head>
        <title>Site Updates</title>
        <link rel="manifest" href="/site.webmanifest" key="manifest" />
        <meta name="theme-color" content="#EAB308" key="theme-color" />
        <link rel="apple-touch-icon" href="/site-icon-192.png" key="apple-touch-icon" />
        <meta name="apple-mobile-web-app-capable" content="yes" key="apple-capable" />
      </Head>

      <header className="flex items-center justify-between gap-3">
        <div><h1 className="text-xl font-extrabold text-gray-900">Site Updates</h1>{user?.organization?.name && <div className="text-xs text-gray-500">{user.organization.name}</div>}</div>
        <div className="flex flex-col items-end gap-1">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${online ? "bg-green-100 text-green-800" : "bg-gray-800 text-white"}`}>{online ? "Online" : "Offline"}</span>
          <a href="/pm" className="inline-block py-2 text-xs text-gray-500 underline">Full app</a>
        </div>
      </header>

      {installEvent && <button onClick={() => installEvent.prompt().then(() => setInstallEvent(null))} className="w-full rounded-xl border border-yellow-400 bg-yellow-50 px-4 py-3 text-sm font-semibold">Install on this phone</button>}
      {!installEvent && /iPhone|iPad/.test(typeof navigator === "undefined" ? "" : navigator.userAgent) && !window.matchMedia?.("(display-mode: standalone)").matches && <p className="text-xs text-gray-500">To install: tap Share, then Add to Home Screen.</p>}

      {msg && <div className={`rounded-xl border p-3 text-sm ${tone[msg.kind]}`}>{msg.text}{expired && <> <a href="/pm/login?next=/pm/site" className="font-bold underline">Sign in</a></>}</div>}

      {(waiting > 0 || failed > 0) && (
        <button onClick={() => { setTab("queue"); sync(); }} className="flex w-full items-center justify-between rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm">
          <span><b>{waiting}</b> waiting to send{failed > 0 && <span className="text-red-700"> · {failed} need attention</span>}</span>
          <span className="font-semibold text-yellow-700">{syncing ? "Sending..." : online ? "Send now" : "Offline"}</span>
        </button>
      )}

      {!canWrite && user && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Your account can look at projects but not send updates. Ask your administrator for access.</div>}

      <Field label="Project">
        <select className={inputCls} value={project} onChange={(e) => pickProject(e.target.value)}>
          <option value="">{projects.length ? "Choose the project" : online ? "Loading..." : "No projects saved on this phone yet: open this page once with a connection"}</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>

      <nav className="grid grid-cols-5 gap-1 rounded-xl bg-gray-200 p-1 text-center text-[11px] font-bold">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-1 py-2.5 ${tab === k ? "bg-white text-gray-900 shadow" : "text-gray-600"}`}>{l}</button>)}
      </nav>

      {tab === "log" && (
        <form onSubmit={saveLog} className="space-y-3">
          <Field label="Work done today *"><textarea className={inputCls} rows={4} required value={log.work} onChange={(e) => setLog({ ...log, work: e.target.value })} placeholder="e.g. Poured the first floor slab" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input className={inputCls} type="date" value={log.date} onChange={(e) => setLog({ ...log, date: e.target.value })} /></Field>
            <Field label="Workers on site"><input className={inputCls} type="number" inputMode="numeric" min="0" value={log.workers} onChange={(e) => setLog({ ...log, workers: e.target.value })} /></Field>
          </div>
          <Field label="Weather"><select className={inputCls} value={log.weather} onChange={(e) => setLog({ ...log, weather: e.target.value })}><option value="">-</option>{["Sunny", "Cloudy", "Rain", "Stopped by weather"].map((w) => <option key={w}>{w}</option>)}</select></Field>
          <Field label="Delays or problems"><textarea className={inputCls} rows={2} value={log.delays} onChange={(e) => setLog({ ...log, delays: e.target.value })} /></Field>
          <Field label="Safety incidents"><textarea className={inputCls} rows={2} value={log.safety} onChange={(e) => setLog({ ...log, safety: e.target.value })} /></Field>
          <button disabled={busy || !canWrite} className={bigBtn}>Save daily log</button>
        </form>
      )}

      {tab === "issue" && (
        <form onSubmit={saveIssue} className="space-y-3">
          <Field label="What is the problem? *"><input className={inputCls} required maxLength={150} value={issue.title} onChange={(e) => setIssue({ ...issue, title: e.target.value })} placeholder="e.g. Crack in the east wall" /></Field>
          <Field label="How serious?"><select className={inputCls} value={issue.severity} onChange={(e) => setIssue({ ...issue, severity: e.target.value })}>{["low", "medium", "high"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></Field>
          <Field label="Details"><textarea className={inputCls} rows={4} value={issue.detail} onChange={(e) => setIssue({ ...issue, detail: e.target.value })} /></Field>
          <button disabled={busy || !canWrite} className={bigBtn}>Save issue</button>
        </form>
      )}

      {tab === "cost" && (
        <form onSubmit={saveCost} className="space-y-3">
          <input ref={readInput} type="file" accept="image/*" className="hidden" onChange={(e) => readReceipt(e.target.files?.[0])} />
          <div className="rounded-xl border border-yellow-300 bg-yellow-50 p-3 space-y-2">
            <button type="button" disabled={reading || busy || !canWrite || !online} onClick={() => readInput.current?.click()} className={bigBtn}>{reading ? "Reading the receipt..." : "Photograph a receipt: fill this in for me"}</button>
            <p className="text-xs text-gray-600">{online ? "The AI reads the receipt and fills in the boxes. You check them, then save." : "Reading a receipt needs a connection. You can still fill the boxes in by hand and attach the photo below."}</p>
          </div>
          {ai && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 space-y-1">
              <div className="font-semibold">Filled in from the receipt. Check each yellow box before you save.</div>
              {ai.warnings.map((w) => <div key={w} className="text-xs">• {w}</div>)}
            </div>
          )}
          <Field label="What was bought or paid for? *"><input className={`${inputCls} ${aiField("item")}`} required maxLength={150} value={cost.item} onChange={(e) => { setCost({ ...cost, item: e.target.value }); edited("item"); }} placeholder="e.g. 50 bags of cement" /></Field>
          <Field label="Amount (UGX) *"><input className={`${inputCls} ${aiField("amount")}`} required type="number" inputMode="decimal" min="0" step="any" value={cost.amount} onChange={(e) => { setCost({ ...cost, amount: e.target.value }); edited("amount"); }} placeholder="e.g. 1750000" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category"><select className={`${inputCls} ${aiField("category")}`} value={cost.category} onChange={(e) => { setCost({ ...cost, category: e.target.value }); edited("category"); }}>{COST_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Date"><input className={`${inputCls} ${aiField("date")}`} type="date" value={cost.date} onChange={(e) => { setCost({ ...cost, date: e.target.value }); edited("date"); }} /></Field>
          </div>
          <Field label="Paid to (supplier or worker)"><input className={`${inputCls} ${aiField("supplier")}`} maxLength={120} value={cost.supplier} onChange={(e) => { setCost({ ...cost, supplier: e.target.value }); edited("supplier"); }} /></Field>
          <input ref={receiptInput} type="file" accept="image/*" className="hidden" onChange={(e) => setReceipt(e.target.files?.[0] || null)} />
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => receiptInput.current?.click()} className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold">{receipt ? "Change receipt photo" : "Add a photo of the receipt"}</button>
            {receipt && <button type="button" onClick={() => { setReceipt(null); if (receiptInput.current) receiptInput.current.value = ""; }} className="text-sm text-red-700">Remove</button>}
          </div>
          {receipt && <p className="text-xs text-gray-500">Receipt attached: {receipt.name}. It is saved with the project&apos;s documents under Invoices.</p>}
          <button disabled={busy || !canWrite} className={bigBtn}>Save expense</button>
        </form>
      )}

      {tab === "photo" && (
        <div className="space-y-3">
          <Field label="Caption (optional)"><input className={inputCls} maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. First floor slab, north side" /></Field>
          <input ref={photoInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => savePhotos([...e.target.files])} />
          <button type="button" disabled={busy || !canWrite} onClick={() => photoInput.current?.click()} className={bigBtn}>{busy ? `Saving ${photoCount}...` : "Take or choose photos"}</button>
          <p className="text-xs text-gray-500">Photos are made smaller to send quickly, and are saved with the project&apos;s documents under Photos.</p>
        </div>
      )}

      {tab === "queue" && (
        <div className="space-y-3">
          <button onClick={() => sync()} disabled={syncing || !online || !waiting} className={bigBtn}>{syncing ? "Sending..." : online ? `Send ${waiting} now` : "Offline: will send by itself"}</button>
          {!queue.length && <p className="rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">Nothing waiting. Everything has been sent.</p>}
          {queue.map((q) => (
            <div key={q.id} className="space-y-1 rounded-xl border bg-white p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold">{KIND[q.kind]} <span className="font-normal text-gray-500">· {projectName(q.kind === "photo" ? q.project : q.data.project)}</span></span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${q.status === "failed" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>{q.status === "failed" ? "Not sent" : "Waiting"}</span>
              </div>
              <div className="break-words text-gray-700">{summary(q)}</div>
              {q.status === "failed" && <div className="text-xs text-red-700">{q.error}</div>}
              <div className="flex gap-4 pt-1 text-xs">
                {q.status === "failed" && <button className="font-semibold text-yellow-700" onClick={async () => { await queuePatch(q.id, { status: "waiting", error: null }); await refresh(); sync(); }}>Try again</button>}
                <button className="text-red-700" onClick={async () => { if (confirm("Remove this update? It has not been sent and will be lost.")) { await queueRemove(q.id); await refresh(); } }}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

Site.bare = true;     // no website menu or footer: just the app
