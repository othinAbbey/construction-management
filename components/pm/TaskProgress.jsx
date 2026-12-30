import { useEffect, useRef, useState } from "react";
import posthog from "posthog-js";
import { api, downloadFile, sendFile, size, when } from "../../lib/pm";
import { Bar, Btn, Select } from "./ui";
import { safeHref } from "../../lib/safe";

/** The stages of a bid, in order (the API sends the same list). */
export const STAGES = [["not_started", "Not started"], ["documents", "Getting the bid documents"], ["site_visit", "Site visit / pre-bid meeting"],
  ["preparing", "Preparing documents"], ["pricing", "Pricing the BOQ"], ["review", "Internal review"], ["submitted", "Bid submitted"]];
const STAGE_INDEX = Object.fromEntries(STAGES.map(([k], i) => [k, i]));
const STATUS_LABEL = { todo: "To do", doing: "In progress", done: "Done" };
const REQ_TONE = { done: "bg-green-100 text-green-800", na: "bg-gray-100 text-gray-500", pending: "bg-amber-50 text-amber-800" };

/** Where the AI reading of a tender stands, as a small label. */
export const AI_LABEL = {
  queued: ["AI reading...", "bg-blue-100 text-blue-800"], reading: ["AI reading...", "bg-blue-100 text-blue-800"],
  done: ["Checklist ready", "bg-green-100 text-green-800"], needs_documents: ["Upload bid documents", "bg-amber-100 text-amber-800"], failed: ["Reading failed", "bg-red-100 text-red-700"],
};
export function AiPill({ status }) {
  const l = AI_LABEL[status]; if (!l) return null;
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${l[1]}`}>{l[0]}</span>;
}

/** A small progress bar with the share of requirements done, or "no checklist yet". */
export function ProgressCell({ task }) {
  const r = task.requirements || { total: 0, done: 0 };
  if (task.progress === null || task.progress === undefined) return <span className="text-xs text-gray-400">No checklist yet</span>;
  return (
    <div className="min-w-[9rem]">
      <div className="flex justify-between text-xs text-gray-600"><span>{task.progress}%</span>{r.total > 0 && <span>{r.done} of {r.total} requirements</span>}</div>
      <Bar pct={task.progress} color={task.progress === 100 ? "bg-green-500" : task.overdue ? "bg-red-500" : "bg-yellow-500"} />
    </div>
  );
}

/** The bid's stages as steps, the current one highlighted. */
export function StageSteps({ stage }) {
  const at = STAGE_INDEX[stage || "not_started"] ?? 0;
  return (
    <ol className="flex flex-wrap gap-1 text-[11px]">
      {STAGES.slice(1).map(([k, l], i) => (
        <li key={k} className={`rounded-full px-2 py-0.5 ${i + 1 < at ? "bg-green-100 text-green-800" : i + 1 === at ? "bg-yellow-400 text-black font-semibold" : "bg-gray-100 text-gray-500"}`}>{l}</li>
      ))}
    </ol>
  );
}

/** Pasted bid-document text in, a list of requirements out; the person ticks the ones to add. */
function PasteReader({ tenderId, onAdded }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState(null);
  const [pick, setPick] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function read() {
    setBusy(true); setErr("");
    try {
      const r = await api(`/api/tenders/${tenderId}/read_requirements`, { method: "POST", body: { text } });
      setFound(r.items); setPick(new Set(r.items.map((x, i) => (x.already ? null : i)).filter((i) => i !== null)));
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function add() {
    setBusy(true); setErr("");
    try {
      const items = found.filter((_, i) => pick.has(i)).map(({ text: t, category }) => ({ text: t, category }));
      onAdded(await api(`/api/tenders/${tenderId}/requirements`, { method: "POST", body: { items, source: "reader" } }));
      setFound(null); setText("");
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <details className="rounded-lg border bg-gray-50 p-3 text-sm">
      <summary className="cursor-pointer font-medium text-gray-800">Paste requirements from a document</summary>
      <p className="mt-2 text-xs text-gray-600">For text you can copy (an email, a page). The app lists what it asks for, and you choose what goes on the checklist.</p>
      {err && <div className="mt-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2">{err}</div>}
      {!found ? (
        <>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="mt-2 w-full rounded-md border border-gray-300 bg-white p-2 text-sm" placeholder={"e.g.\n1. A certified copy of the certificate of incorporation\n2. Bid security of UGX 5,000,000"} />
          <Btn type="button" disabled={busy || text.trim().length < 20} onClick={read}>{busy ? "Reading..." : "Find requirements"}</Btn>
        </>
      ) : !found.length ? (
        <div className="mt-2 space-y-2"><p className="text-sm text-gray-600">No requirements found in that text.</p><Btn type="button" kind="secondary" onClick={() => setFound(null)}>Try other text</Btn></div>
      ) : (
        <div className="mt-2 space-y-2">
          <div className="text-xs text-gray-600">{found.length} found. Untick any you don't need.</div>
          <ul className="max-h-72 overflow-y-auto divide-y rounded-md border bg-white">
            {found.map((x, i) => (
              <li key={i} className="flex items-start gap-2 p-2">
                <input type="checkbox" className="mt-1" checked={pick.has(i)} disabled={x.already} onChange={() => setPick((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })} />
                <div className="flex-1"><div className={x.already ? "text-gray-400" : ""}>{x.text}</div><div className="text-[11px] text-gray-500">{x.category}{x.already ? " · already on the checklist" : ""}</div></div>
              </li>
            ))}
          </ul>
          <div className="flex gap-2"><Btn type="button" disabled={busy || !pick.size} onClick={add}>Add {pick.size} to the checklist</Btn><Btn type="button" kind="secondary" onClick={() => setFound(null)}>Back</Btn></div>
        </div>
      )}
    </details>
  );
}

/** What the AI found, and the button to read again. */
function AiFindings({ bid, busy, onRead }) {
  const ai = bid.ai, f = ai.found || {};
  const reading = ["queued", "reading"].includes(ai.status);
  const facts = [["Submission deadline", f.deadline], ["Bid security", f.bid_security], ["Site visit / pre-bid meeting", f.site_visit], ["How to get the bid documents", f.how_to_obtain], ["Fee for the documents", f.document_fee]].filter(([, v]) => v);
  return (
    <section className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold flex items-center gap-2">AI reading of the bid <AiPill status={ai.status} /></h3>
        {bid.can_edit && (bid.tender.url || bid.documents.length > 0) && <Btn type="button" kind="secondary" disabled={busy || reading} onClick={onRead}>{reading ? "Reading..." : ai.status ? "Read again" : "Read with AI"}</Btn>}
      </div>
      {!ai.status && <p className="text-sm text-gray-600">{bid.tender.url ? "Not read yet. It is read by itself when the tender is marked interested, or click Read with AI." : "No link to the notice. Upload the bid documents below and they will be read."}</p>}
      {reading && <p className="text-sm text-gray-600">Reading the notice{bid.documents.length ? " and the uploaded documents" : ""}. This usually takes under a minute; the checklist fills in by itself.</p>}
      {ai.error && <p className={`text-sm ${ai.status === "failed" ? "text-red-700" : "text-amber-800"}`}>{ai.error.charAt(0).toUpperCase() + ai.error.slice(1)}</p>}
      {f.summary && <p className="text-sm text-gray-800">{f.summary}</p>}
      {facts.length > 0 && <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-2 text-sm">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-gray-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>}
      {(f.sources?.length > 0 || f.skipped?.length > 0) && (
        <div className="text-xs text-gray-500">
          {f.sources?.length > 0 && <>Read: {f.sources.join(", ")}. </>}
          {f.skipped?.length > 0 && <>Could not read: {f.skipped.map((s) => `${s.name} (${s.reason})`).join("; ")}. </>}
          {ai.read_at && <>{f.reader === "built-in" ? "Built-in reader" : "AI"}, {when(ai.read_at)}.</>}
        </div>
      )}
      {!ai.available && <p className="text-xs text-gray-500">The AI is not switched on for this site yet, so only notice web pages are read, with the built-in reader. An administrator can add the AI key on the server.</p>}
      <p className="text-[11px] text-gray-400">Always check the checklist against the bid documents before submitting.</p>
    </section>
  );
}


const ACCESS_TONE = { free_download: "bg-green-100 text-green-800", free_email: "bg-green-100 text-green-800", collect: "bg-green-100 text-green-800", paid_email: "bg-amber-100 text-amber-900", paid_other: "bg-amber-100 text-amber-900" };
const REQ_STATUS = { sent: "Request sent. Waiting for the documents.", awaiting_proof: "Request sent. Pay, then upload the proof of payment below.", proof_ready: "Proof of payment uploaded. Send it to the buyer below.", proof_sent: "Proof of payment sent. Waiting for the documents." };

/** Getting the bid documents: what the notice says (free or bought, how), an AI-drafted request email, and the proof of payment when they are bought. */
function GetDocuments({ bid, setErr }) {
  const tenderId = bid.tender.id;
  const [s, setS] = useState(null), [draft, setDraft] = useState(null), [busy, setBusy] = useState(false), [proofNote, setProofNote] = useState("");
  const proof = useRef(null);
  const load = () => api(`/api/tenders/${tenderId}/doc-request`).then(setS).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [tenderId, bid.ai?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (fn) => { setBusy(true); setErr(""); try { await fn(); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  if (!s) return null;
  const facts = [["Closes", s.deadline], ["Bid security", s.bid_security], ["Site visit / pre-bid meeting", s.site_visit], ["Fee for the documents", s.fee], ["How to get them", s.how_to_obtain]].filter(([, v]) => v);
  const edit = bid.can_edit, req = s.request;
  const startDraft = () => run(async () => { const d = await api(`/api/tenders/${tenderId}/doc-request/draft`, { method: "POST", body: { paid: s.paid === true } }); setDraft(d); });
  const send = () => run(async () => {
    await api(`/api/tenders/${tenderId}/doc-request/send`, { method: "POST", body: { to: draft.to, cc: draft.cc, subject: draft.subject, body: draft.body, paid: draft.paid } });
    posthog.capture("tender_document_request_sent", { paid: draft.paid === true });
    setDraft(null); await load();
  });
  const uploadProof = () => { const f = proof.current?.files?.[0]; if (!f) return setErr("Choose the receipt or proof of payment first."); run(async () => { await sendFile(`/api/tenders/${tenderId}/doc-request/proof?name=${encodeURIComponent(f.name)}`, f, { explain: true }); proof.current.value = ""; await load(); }); };
  const sendProof = () => run(async () => { await api(`/api/tenders/${tenderId}/doc-request/proof/send`, { method: "POST", body: proofNote ? { message: proofNote } : {} }); setProofNote(""); await load(); });
  return (
    <section className="space-y-3 rounded-xl border border-yellow-300 bg-yellow-50/40 p-4">
      <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">Get the bid documents</h3>
        {s.access_label ? <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ACCESS_TONE[s.access] || "bg-gray-100"}`}>{s.access_label}</span>
          : <span className="text-xs text-gray-500">{s.read ? "The notice does not say how to get the documents." : "Reading the notice..."}</span>}</div>
      {facts.length > 0 && <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-2 text-sm">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-gray-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>}
      {s.contacts?.length > 0 && <div className="text-sm"><div className="text-xs text-gray-500">Email addresses in the notice</div><ul className="mt-0.5 space-y-0.5">{s.contacts.map((c) => <li key={c.email}><span className="font-medium">{c.email}</span> <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${c.purpose === "documents_request" ? "bg-green-100 text-green-800" : c.purpose === "bid_submission" ? "bg-red-100 text-red-800" : "bg-gray-100 text-gray-700"}`}>{c.label}</span>{c.note && <span className="ml-1 text-xs text-gray-500">&ldquo;{c.note}&rdquo;</span>}</li>)}</ul></div>}
      {s.access === "free_download" && s.documents_url && <p className="text-sm">The notice says the documents are free to download. <a href={safeHref(s.documents_url)} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 hover:underline">Open the download page &#8599;</a>, then upload what you get under Bid documents below, and the checklist fills in.</p>}
      {s.access === "collect" && <p className="text-sm">The notice says to collect the documents free at the office. Upload them below once you have them.</p>}
      {s.access === "paid_other" && <p className="text-sm">The notice says the documents are bought at an office, bank or portal{s.documents_url ? <> (<a href={safeHref(s.documents_url)} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">portal &#8599;</a>)</> : ""}. After paying, upload the receipt as proof and the documents below.</p>}
      {req && <p className="rounded-lg border bg-white p-2 text-sm"><b>{REQ_STATUS[req.status]}</b> <span className="text-gray-500">Sent to {req.to}{req.cc.length ? `, copied to ${req.cc.join(", ")}` : ""}, {when(req.sent_at)}.</span></p>}
      {edit && (s.needs_email || s.access === null) && !draft && <div className="flex flex-wrap items-center gap-2">
        <Btn type="button" disabled={busy || !s.email_on} onClick={startDraft}>{busy ? "Drafting..." : req ? "Write another request" : "Request bid documents"}</Btn>
        {!s.email_on && <span className="text-xs text-amber-800">Email is not switched on for this site yet (an administrator sets RESEND_API_KEY on the server).</span>}
        {s.access === null && <span className="text-xs text-gray-500">The notice did not say how, so check the address before sending.</span>}
      </div>}
      {draft && (
        <div className="space-y-2 rounded-lg border bg-white p-3">
          <p className="text-xs text-gray-500">{draft.by === "ai" ? "Drafted by the AI from the notice." : "A standard request."} Read and change it. Nothing is sent until you press Send. Replies come to your own email address.</p>
          <label className="block text-sm text-gray-600">To<input list="notice-emails" className="mt-1 w-full border border-gray-300 rounded-md px-2.5 py-1.5" value={draft.to} placeholder="choose an address from the notice, or type one" onChange={(e) => setDraft({ ...draft, to: e.target.value })} /></label>
          <datalist id="notice-emails">{(s.contacts || []).map((c) => <option key={c.email} value={c.email}>{c.label}</option>)}</datalist>
          {(() => { const c = (s.contacts || []).find((x) => x.email === draft.to.trim().toLowerCase()); return c && c.purpose === "bid_submission" ? <p className="text-xs text-red-700">The notice gives this address for submitting bids, not for asking for documents. Check before sending.</p> : null; })()}
          {s.cc_options.length > 0 && <fieldset className="text-sm text-gray-600"><legend>Copy (cc) the team</legend>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{s.cc_options.map((u) => <label key={u.email} className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.cc.includes(u.email)} onChange={(e) => setDraft({ ...draft, cc: e.target.checked ? [...draft.cc, u.email] : draft.cc.filter((x) => x !== u.email) })} />{u.name}</label>)}</div></fieldset>}
          <label className="block text-sm text-gray-600">Subject<input className="mt-1 w-full border border-gray-300 rounded-md px-2.5 py-1.5" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></label>
          <label className="block text-sm text-gray-600">Message<textarea rows={9} className="mt-1 w-full border border-gray-300 rounded-md px-2.5 py-1.5 text-sm" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
          <label className="inline-flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={draft.paid} onChange={(e) => setDraft({ ...draft, paid: e.target.checked })} /> The documents are bought (I will upload proof of payment next)</label>
          <div className="flex justify-end gap-2"><Btn type="button" kind="secondary" onClick={() => setDraft(null)}>Cancel</Btn><Btn type="button" disabled={busy || !draft.to.trim()} onClick={send}>{busy ? "Sending..." : "Send request"}</Btn></div>
        </div>
      )}
      {edit && req?.paid && req.status !== "proof_sent" && (
        <div className="space-y-2 rounded-lg border bg-white p-3">
          <h4 className="text-sm font-semibold">Proof of payment</h4>
          <p className="text-xs text-gray-500">After you pay, upload the receipt, bank slip or screenshot (PDF, JPG or PNG). It is sent to {req.to} so they can issue the documents.</p>
          <input ref={proof} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="block w-full text-sm" />
          <div className="flex flex-wrap gap-2"><Btn type="button" kind="secondary" disabled={busy} onClick={uploadProof}>{req.proof ? "Replace the proof" : "Upload the proof"}</Btn></div>
          {req.proof && <>
            <p className="text-sm">Uploaded: <b>{req.proof.name}</b> ({size(req.proof.size)})</p>
            <label className="block text-sm text-gray-600">Message with the proof (optional)<textarea rows={3} className="mt-1 w-full border border-gray-300 rounded-md px-2.5 py-1.5 text-sm" value={proofNote} onChange={(e) => setProofNote(e.target.value)} placeholder="A short standard message is used if you leave this empty" /></label>
            <Btn type="button" disabled={busy} onClick={sendProof}>{busy ? "Sending..." : "Send the proof of payment"}</Btn></>}
        </div>
      )}
      {req && !draft && <p className="text-xs text-gray-500">When the documents arrive by email or from the website, upload them under Bid documents below; the AI reads them and fills in the checklist.</p>}
    </section>
  );
}

/** What it costs to submit this bid: the document fee, bid security, site visit and the rest, totalled per currency (never mixed). The sums are worked out by the server. */
function BidCosts({ bid, setErr }) {
  const tenderId = bid.tender.id;
  const [c, setC] = useState(null), [busy, setBusy] = useState(false), [f, setF] = useState({ kind: "other", label: "", amount: "", currency: "UGX" });
  const load = () => api(`/api/tenders/${tenderId}/bid-costs`).then(setC).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [tenderId, bid.ai?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (fn) => { setBusy(true); setErr(""); try { setC(await fn()); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  if (!c) return null;
  const edit = c.can_edit, fmt = (n) => Number(n).toLocaleString("en-UG", { maximumFractionDigits: 2 });
  const suggest = () => run(() => api(`/api/tenders/${tenderId}/bid-costs/suggest`, { method: "POST" }));
  const patch = (id, body) => run(() => api(`/api/bid_costs/${id}`, { method: "PATCH", body }));
  const price = (i) => { const v = prompt(`Amount for "${i.label}" (${i.currency}):`, i.amount ?? ""); if (v !== null) patch(i.id, { amount: v.trim() === "" ? null : v.replace(/,/g, "") }); };
  const add = (e) => { e.preventDefault(); run(async () => { const r = await api(`/api/tenders/${tenderId}/bid-costs`, { method: "POST", body: { ...f, label: f.label || c.kinds[f.kind], amount: f.amount === "" ? null : f.amount } }); setF({ kind: "other", label: "", amount: "", currency: c.default_currency }); return r; }); };
  const currencies = Object.entries(c.by_currency);
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Cost of this bid</h3>
        {edit && <Btn type="button" kind="secondary" disabled={busy} onClick={suggest}>{c.items.some((i) => i.source === "notice") ? "Check the notice for more costs" : "Work out the costs from the notice"}</Btn>}</div>
      {!c.items.length && <p className="text-sm text-gray-500">{edit ? "Nothing yet. Press the button to take the document fee, bid security and site visit from the notice, or add costs yourself below." : "No costs listed yet."}</p>}
      {currencies.length > 0 && <div className="grid gap-2 sm:grid-cols-2">{currencies.map(([cur, t]) => (
        <div key={cur} className="rounded-lg bg-gray-50 p-3 text-sm space-y-0.5">
          <div className="font-semibold">Total {cur} {fmt(t.total)}</div>
          <div className="text-xs text-gray-600">Comes back if you do not win (cash bid security): {cur} {fmt(t.refundable)}</div>
          <div className="text-xs text-gray-600">Spent for good (fees, visit, printing...): {cur} {fmt(t.non_recoverable)}</div>
          <div className="text-xs text-gray-600">Already paid {cur} {fmt(t.paid)} &middot; still to pay {cur} {fmt(t.to_pay)}</div>
        </div>))}</div>}
      {c.unpriced.length > 0 && <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-sm text-amber-900">Not priced yet, so not in the totals: {c.unpriced.map((u) => u.label).join("; ")}.</p>}
      {c.items.length > 0 && <ul className="divide-y rounded-lg border bg-white">{c.items.map((i) => (
        <li key={i.id} className="flex flex-wrap items-start justify-between gap-2 p-2.5 text-sm">
          <div className="min-w-0 flex-1"><div className="font-medium">{i.label} <span className="ml-1 text-xs font-normal text-gray-500">{c.kinds[i.kind]}{i.refundable ? " · comes back if not won" : ""}</span></div>
            {i.note && <div className="text-xs text-gray-500">{i.note}</div>}</div>
          <div className="flex items-center gap-3"><span className={i.amount == null ? "text-amber-800" : "font-semibold"}>{i.amount == null ? "no price yet" : `${i.currency} ${fmt(i.amount)}`}</span>
            {edit && <><button className="text-xs text-blue-700 hover:underline" onClick={() => price(i)}>{i.amount == null ? "Enter price" : "Change"}</button>
              <label className="inline-flex items-center gap-1 text-xs text-gray-600"><input type="checkbox" checked={i.status === "paid"} onChange={(e) => patch(i.id, { status: e.target.checked ? "paid" : "estimated" })} />paid</label>
              <button className="text-xs text-red-700 hover:underline" onClick={() => confirm(`Remove "${i.label}"?`) && run(() => api(`/api/bid_costs/${i.id}`, { method: "DELETE" }))}>Remove</button></>}</div>
        </li>))}</ul>}
      {edit && <form onSubmit={add} className="grid gap-2 sm:grid-cols-5 items-end">
        <Select label="Kind" value={f.kind} blank={null} onChange={(v) => setF({ ...f, kind: v })} options={Object.entries(c.kinds).map(([v, l]) => ({ v, l }))} />
        <label className="text-sm text-gray-600 sm:col-span-2">Label<input className="mt-1 w-full border border-gray-300 rounded-md px-2.5 py-1.5" value={f.label} placeholder={c.kinds[f.kind]} onChange={(e) => setF({ ...f, label: e.target.value })} /></label>
        <label className="text-sm text-gray-600">Amount<input type="number" min="0" step="any" className="mt-1 w-full border border-gray-300 rounded-md px-2.5 py-1.5" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></label>
        <div className="flex gap-2"><Select label="Currency" value={f.currency} blank={null} onChange={(v) => setF({ ...f, currency: v })} options={c.currencies.map((x) => ({ v: x, l: x }))} /><Btn disabled={busy}>Add</Btn></div>
      </form>}
      <p className="text-[11px] text-gray-400">Amounts in different currencies are never added together or converted. A percentage security is worked out from the tender's estimated value; change it when your bid price is known.</p>
    </section>
  );
}

/** Bid documents uploaded by the company: bought, collected, or received by email. */
function BidDocuments({ bid, busy, setBusy, onChange, setErr }) {
  const input = useRef(null);
  async function upload(files) {
    setBusy(true); setErr("");
    try { let last; for (const file of files) last = await sendFile(`/api/tenders/${bid.tender.id}/documents?name=${encodeURIComponent(file.name)}`, file); if (last) onChange(last); }
    catch (e) { setErr(e.message); } finally { setBusy(false); if (input.current) input.current.value = ""; }
  }
  const remove = async (d) => { if (!confirm(`Remove ${d.name}?`)) return; try { onChange(await api(`/api/tender_documents/${d.id}`, { method: "DELETE" })); } catch (e) { setErr(e.message); } };
  return (
    <section className={`space-y-2 rounded-xl border p-4 ${bid.ai.status === "needs_documents" ? "border-amber-300 bg-amber-50/50" : ""}`}>
      <h3 className="font-semibold">Bid documents</h3>
      <p className="text-sm text-gray-600">If the documents had to be bought, collected from the buyer, or came by email, upload them here (PDF, Word or text). The AI reads them and adds what they ask for to the checklist.</p>
      {bid.documents.filter((d) => d.purpose !== "draft").length > 0 && (
        <ul className="divide-y rounded-lg border bg-white">
          {bid.documents.filter((d) => d.purpose !== "draft").map((d) => (
            <li key={d.id} className="flex items-center gap-2 p-2.5 text-sm">
              <button className="flex-1 min-w-0 truncate text-left text-blue-700 hover:underline" onClick={() => downloadFile(d, `/api/tender_documents/${d.id}/download`).catch((e) => setErr(e.message))}>{d.name}</button>
              <span className="text-xs text-gray-500 whitespace-nowrap">{size(d.size)} · {d.uploaded_by_name || d.uploaded_by_email || ""}</span>
              {bid.can_edit && <button className="text-xs text-red-600 hover:underline" onClick={() => remove(d)}>Remove</button>}
            </li>
          ))}
        </ul>
      )}
      {bid.can_edit && (
        <label className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-4 text-sm text-gray-600 hover:bg-gray-50 ${busy ? "opacity-50" : ""}`}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy && e.dataTransfer.files.length) upload([...e.dataTransfer.files]); }}>
          <span className="font-semibold text-gray-800">{busy ? "Uploading..." : "Upload bid documents"}</span>
          <span className="text-xs">Click or drop PDF, Word (.docx) or text files, up to 25 MB each</span>
          <input ref={input} type="file" multiple accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp" className="hidden" disabled={busy} onChange={(e) => e.target.files.length && upload([...e.target.files])} />
        </label>
      )}
    </section>
  );
}

const kampalaDate = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10);
/** "Fri 5 Dec, end of day" or "Fri 5 Dec, 10:30" for a requirement's due time (Kampala time). */
const dueText = (iso) => {
  const t = new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(11, 16);
  return `${new Date(iso).toLocaleDateString("en-GB", { timeZone: "Africa/Kampala", weekday: "short", day: "numeric", month: "short" })}, ${t === "17:00" ? "end of day" : t}`;
};

/** The requirements checklist of a tender, grouped by kind. */
function Checklist({ bid, onChange, setErr }) {
  const [newReq, setNewReq] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (p) => { setBusy(true); setErr(""); try { onChange(await p); return true; } catch (e) { setErr(e.message); return false; } finally { setBusy(false); } };
  const setReq = (r, body) => run(api(`/api/tender_requirements/${r.id}`, { method: "PATCH", body }));
  const groups = {}; for (const r of bid.checklist) (groups[r.category || "Other"] ||= []).push(r);
  const counted = bid.checklist.filter((r) => r.status !== "na"), done = counted.filter((r) => r.status === "done").length;
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-2"><h3 className="font-semibold">Requirements checklist</h3>{counted.length > 0 && <span className="text-sm text-gray-600">{done} of {counted.length} ready</span>}</div>
      {!bid.checklist.length && <p className="text-sm text-gray-500">{bid.can_edit ? "Nothing yet. The AI fills this in from the notice and the bid documents. If the notice is a picture, add a photo or screenshot of it under Bid documents and press Read again. You can also add items yourself." : "No requirements listed yet."}</p>}
      {Object.entries(groups).map(([g, items]) => (
        <div key={g}>
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 mt-2">{g}</div>
          <ul className="divide-y rounded-lg border">
            {items.map((r) => (
              <li key={r.id} className="p-2.5 text-sm flex items-start gap-2">
                <input type="checkbox" className="mt-1" aria-label="Ready" checked={r.status === "done"} disabled={!bid.can_edit || busy || r.status === "na"} onChange={() => setReq(r, { status: r.status === "done" ? "pending" : "done" })} />
                <div className="flex-1 min-w-0">
                  <div className={r.status === "na" ? "line-through text-gray-400" : r.status === "done" ? "text-gray-600" : ""}>{r.text}{r.mandatory ? <span className="ml-1 rounded bg-red-50 px-1 text-[10px] font-semibold text-red-700">mandatory</span> : null}</div>
                  <div className="text-[11px] text-gray-500 flex flex-wrap gap-2">
                    <span className={`rounded px-1.5 ${REQ_TONE[r.status]}`}>{r.status === "na" ? "not applicable" : r.status === "done" ? "ready" : "to do"}</span>
                    {r.status === "done" && (r.done_by_name || r.done_by_email) && <span>by {r.done_by_name || r.done_by_email}, {when(r.done_at)}</span>}
                    {r.source === "assistant" && <span className="text-blue-700">found by the AI{r.found_in ? ` in ${r.found_in}` : ""}</span>}
                    {r.source === "reader" && <span>found in pasted text</span>}
                    {r.note && <span className="text-gray-700">Note: {r.note}</span>}
                    {r.due_at && r.status === "pending" && <span className={`rounded px-1.5 font-medium ${Date.parse(r.due_at) < Date.now() ? "bg-red-100 text-red-700" : "bg-blue-50 text-blue-800"}`}>{Date.parse(r.due_at) < Date.now() ? "overdue, was due" : "due"} {dueText(r.due_at)}</span>}
                  </div>
                </div>
                {bid.can_edit && (
                  <div className="flex flex-col items-end gap-0.5 text-[11px]">
                    <button className="text-blue-700 hover:underline" onClick={() => { const n = prompt("Note for this requirement:", r.note || ""); if (n !== null) setReq(r, { note: n }); }}>Note</button>
                    {r.status === "pending" && <label className="text-gray-600" title="The assistant asks how it is going when this passes (end of day)">Due <input type="date" disabled={busy} value={r.due_at ? kampalaDate(r.due_at) : ""} onChange={(e) => setReq(r, e.target.value ? { due: e.target.value } : { due_at: null })} className="w-[7.4rem] rounded border border-gray-300 px-1 py-0.5 text-[11px]" /></label>}
                    <button className="text-gray-600 hover:underline" onClick={() => setReq(r, { status: r.status === "na" ? "pending" : "na" })}>{r.status === "na" ? "Applies" : "N/A"}</button>
                    <button className="text-red-600 hover:underline" onClick={() => confirm("Remove this requirement?") && run(api(`/api/tender_requirements/${r.id}`, { method: "DELETE" }))}>Remove</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {bid.can_edit && (
        <>
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await run(api(`/api/tenders/${bid.tender.id}/requirements`, { method: "POST", body: { text: newReq } }))) setNewReq(""); }}>
            <input value={newReq} onChange={(e) => setNewReq(e.target.value)} placeholder="Add a requirement, e.g. Tax clearance certificate" className="flex-1 rounded-md border border-gray-300 px-2.5 py-1.5 text-sm" />
            <Btn disabled={busy || !newReq.trim()}>Add</Btn>
          </form>
          <PasteReader tenderId={bid.tender.id} onAdded={onChange} />
        </>
      )}
    </section>
  );
}

const VERDICT = {
  ready: ["Looks ready to submit", "border-green-300 bg-green-50 text-green-900"],
  nearly: ["Nearly ready: a few things to look at", "border-amber-300 bg-amber-50 text-amber-900"],
  not_ready: ["Not ready: fix these first", "border-red-300 bg-red-50 text-red-900"],
};
const FINDING = { covered: ["Covered", "bg-green-100 text-green-800"], partly: ["Partly", "bg-amber-100 text-amber-800"], missing: ["Missing", "bg-red-100 text-red-700"],
  cannot_tell: ["Cannot tell", "bg-gray-100 text-gray-600"], not_checked: ["Not checked", "bg-gray-100 text-gray-600"] };
const SEVERITY = { high: ["High", "bg-red-100 text-red-700"], medium: ["Medium", "bg-amber-100 text-amber-800"], low: ["Low", "bg-gray-100 text-gray-600"] };


const READY = {
  ready: ["Ready: your documents cover what the tender asks for", "border-green-300 bg-green-50 text-green-900"],
  nearly: ["Nearly ready: some documents to get or renew", "border-amber-300 bg-amber-50 text-amber-900"],
  not_ready: ["Not ready: a required document is missing or out of date", "border-red-300 bg-red-50 text-red-900"],
};
const READY_ITEM = { ready: ["Have it", "bg-green-100 text-green-800"], expired: ["Renew", "bg-red-100 text-red-700"], missing: ["Missing", "bg-red-100 text-red-700"],
  specific: ["Prepare for this tender", "bg-blue-100 text-blue-800"], unknown: ["Check by hand", "bg-gray-100 text-gray-600"], na: ["Not applicable", "bg-gray-100 text-gray-600"] };

/**
 * How ready is the company? The tender's requirements against the documents kept under Company Documents. Standing documents (registration,
 * licence, tax clearance...) are matched to the library; things made for one tender (bid security, form of bid...) are listed as "prepare".
 * The score and verdict are worked out by the server; expired documents do not count.
 */
function Readiness({ bid, setErr }) {
  const tenderId = bid.tender.id;
  const [r, setR] = useState(null), [busy, setBusy] = useState(false), [loaded, setLoaded] = useState(false);
  useEffect(() => { api(`/api/tenders/${tenderId}/readiness`).then((x) => { setR(x.id ? x : null); setLoaded(true); }).catch(() => setLoaded(true)); }, [tenderId]);
  if (!loaded || (!bid.can_edit && !r) || !bid.checklist.length) return null;
  async function run() {
    setBusy(true); setErr("");
    try { setR(await api(`/api/tenders/${tenderId}/readiness`, { method: "POST", timeout: 150000 })); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const order = ["expired", "missing", "unknown", "specific", "ready", "na"];
  const items = [...(r?.items || [])].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return (
    <div className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">How ready is the company?</h3>
        <a href="/pm/company-documents" className="text-sm text-blue-700 hover:underline">Company documents</a>
      </div>
      <p className="text-sm text-gray-600">Compares what this tender asks for with the documents you keep once for all tenders.</p>
      {bid.can_edit && <Btn type="button" disabled={busy} onClick={run}>{busy ? "Checking..." : r ? "Check again" : "Check readiness"}</Btn>}
      {r && (
        <>
          <div className={`rounded-lg border p-3 text-sm ${READY[r.verdict][1]}`}>
            <div className="font-bold">{READY[r.verdict][0]}</div>
            <div className="mt-1 flex items-center gap-2"><div className="w-40"><Bar pct={r.score} /></div><span className="font-semibold">{r.score}%</span><span className="text-xs opacity-80">of the standing documents asked for are in your library and valid</span></div>
            {r.note && <p className="mt-1 text-xs">{r.note}</p>}
            <p className="mt-1 text-[11px] opacity-80">Checked {when(r.created)}{r.ai_used ? "" : " (matched by wording, not read by the AI)"}</p>
          </div>
          {r.stale && <div className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">Your documents or this checklist have changed since this check. {bid.can_edit && "Check again to update it."}</div>}
          <ul className="divide-y rounded-lg border bg-white">
            {items.map((i) => (
              <li key={i.id} className="p-2.5 text-sm">
                <div className="flex items-start justify-between gap-2"><span>{i.text}{i.mandatory && <span className="ml-1 text-[11px] font-semibold text-red-700">required</span>}</span><span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${READY_ITEM[i.status][1]}`}>{READY_ITEM[i.status][0]}</span></div>
                {i.documents?.length > 0 && <div className="mt-0.5 text-xs text-gray-600">{i.documents.map((d) => `${d.name}${d.expires ? ` (valid to ${d.expires})` : ""}`).join(", ")}</div>}
                {i.reason && i.status !== "ready" && <div className="mt-0.5 text-xs text-gray-600">{i.reason}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * Check your bid before you submit: upload the DRAFT of your bid, and the AI compares it with the requirements, showing where each
 * is covered (the file and a quote) or what is missing or wrong. It never changes the checklist by itself: "Tick the covered ones" is a
 * button you press, and it records where each was found. The verdict is worked out by the server, not by the AI.
 */
function BidCheck({ bid, onChange, setErr }) {
  const input = useRef(null);
  const [check, setCheck] = useState(null), [busy, setBusy] = useState(""), [loaded, setLoaded] = useState(false);
  const drafts = bid.documents.filter((d) => d.purpose === "draft");
  const tenderId = bid.tender.id;
  useEffect(() => { api(`/api/tenders/${tenderId}/check`).then((c) => { setCheck(c.id ? c : null); setLoaded(true); }).catch(() => setLoaded(true)); }, [tenderId, drafts.map((d) => d.id).join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!loaded || (!bid.can_edit && !check)) return null;

  async function upload(files) {
    setBusy("upload"); setErr("");
    try { let last; for (const file of files) last = await sendFile(`/api/tenders/${tenderId}/documents?name=${encodeURIComponent(file.name)}&purpose=draft&read=0`, file); if (last) onChange(last); }
    catch (e) { setErr(e.message); } finally { setBusy(""); if (input.current) input.current.value = ""; }
  }
  const remove = async (d) => { if (!confirm(`Remove ${d.name}?`)) return; try { onChange(await api(`/api/tender_documents/${d.id}`, { method: "DELETE" })); } catch (e) { setErr(e.message); } };
  async function run() {
    setBusy("check"); setErr("");
    try { setCheck(await api(`/api/tenders/${tenderId}/check`, { method: "POST", timeout: 200000 })); } catch (e) { setErr(e.message); } finally { setBusy(""); }
  }
  async function tick() {
    setBusy("tick"); setErr("");
    try { const r = await api(`/api/tenders/${tenderId}/check/tick`, { method: "POST" }); onChange(r.bid); setCheck(await api(`/api/tenders/${tenderId}/check`)); } catch (e) { setErr(e.message); } finally { setBusy(""); }
  }

  const reqs = check?.requirements || [], covered = reqs.filter((r) => r.status === "covered");
  const attention = reqs.filter((r) => r.status !== "covered").sort((a, b) => Number(b.mandatory) - Number(a.mandatory));
  const tickable = covered.filter((r) => r.checklist === "pending");
  const problems = [...(check?.rules || []), ...(check?.issues || [])].sort((a, b) => ["high", "medium", "low"].indexOf(a.severity) - ["high", "medium", "low"].indexOf(b.severity));
  return (
    <section className="space-y-3 rounded-xl border-2 border-yellow-300 bg-yellow-50/30 p-4">
      <div>
        <h3 className="font-semibold">Check your bid before you submit</h3>
        <p className="text-sm text-gray-600">Upload the draft of your bid (PDF, Word or text). The AI compares it with the requirements above, shows where each one is covered, and points out what is missing or wrong. You decide what to fix.</p>
      </div>
      {drafts.length > 0 && (
        <ul className="divide-y rounded-lg border bg-white">
          {drafts.map((d) => (
            <li key={d.id} className="flex items-center gap-2 p-2.5 text-sm">
              <button className="flex-1 min-w-0 truncate text-left text-blue-700 hover:underline" onClick={() => downloadFile(d, `/api/tender_documents/${d.id}/download`).catch((e) => setErr(e.message))}>{d.name}</button>
              <span className="whitespace-nowrap text-xs text-gray-500">{size(d.size)}</span>
              {bid.can_edit && <button className="text-xs text-red-600 hover:underline" onClick={() => remove(d)}>Remove</button>}
            </li>
          ))}
        </ul>
      )}
      {bid.can_edit && (
        <div className="flex flex-wrap items-stretch gap-2">
          <label className={`flex flex-1 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed bg-white p-3 text-sm text-gray-600 hover:bg-gray-50 ${busy ? "opacity-50" : ""}`} style={{ minWidth: "12rem" }}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy && e.dataTransfer.files.length) upload([...e.dataTransfer.files]); }}>
            <span className="font-semibold text-gray-800">{busy === "upload" ? "Uploading..." : "Upload your draft bid"}</span>
            <span className="text-xs">Click or drop PDF, Word (.docx) or text files</span>
            <input ref={input} type="file" multiple accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp" className="hidden" disabled={!!busy} onChange={(e) => e.target.files.length && upload([...e.target.files])} />
          </label>
          <Btn type="button" disabled={!!busy || !drafts.length} onClick={run}>{busy === "check" ? "Checking... this can take a minute" : check ? "Check again" : "Check my bid"}</Btn>
        </div>
      )}

      {check && (
        <div className="space-y-3">
          <div className={`rounded-lg border p-3 text-sm ${VERDICT[check.verdict][1]}`}>
            <div className="font-bold">{VERDICT[check.verdict][0]}</div>
            {check.summary && <p className="mt-0.5">{check.summary}</p>}
            {check.note && <p className="mt-1 text-xs">{check.note}</p>}
            <p className="mt-1 text-[11px] opacity-80">Checked {when(check.created)} · read {check.documents.join(", ")}{check.ai_used ? "" : " (not read: the AI is off)"}</p>
          </div>
          {check.stale && <div className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">Your draft files have changed since this check, so it may be out of date. {bid.can_edit ? "Press Check again." : ""}</div>}

          {problems.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Problems found</div>
              <ul className="mt-1 space-y-1.5">{problems.map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-sm"><span className={`mt-0.5 shrink-0 rounded px-1.5 text-[10px] font-bold ${SEVERITY[p.severity][1]}`}>{SEVERITY[p.severity][0]}</span><span>{p.text}{p.file && <span className="text-xs text-gray-500"> · {p.file}</span>}</span></li>
              ))}</ul>
            </div>
          )}

          {attention.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Needs your attention ({attention.length})</div>
              <ul className="mt-1 divide-y rounded-lg border bg-white">{attention.map((r) => (
                <li key={r.id} className="p-2.5 text-sm">
                  <div className="flex items-start gap-2"><span className={`mt-0.5 shrink-0 rounded px-1.5 text-[10px] font-bold ${FINDING[r.status][1]}`}>{FINDING[r.status][0]}</span><span>{r.text}{r.mandatory && <span className="ml-1 rounded bg-red-50 px-1 text-[10px] font-semibold text-red-700">mandatory</span>}</span></div>
                  {r.issue && <div className="ml-1 mt-0.5 pl-12 text-xs text-gray-700">{r.issue}</div>}
                  {r.evidence && <div className="pl-12 text-xs text-gray-500">{r.file}: &ldquo;{r.evidence}&rdquo;</div>}
                </li>
              ))}</ul>
            </div>
          )}

          {covered.length > 0 && (
            <details className="rounded-lg border bg-white">
              <summary className="cursor-pointer p-2.5 text-sm font-medium text-gray-800">Covered in your draft ({covered.length})</summary>
              <ul className="divide-y border-t">{covered.map((r) => (
                <li key={r.id} className="p-2.5 text-sm"><div>{r.text}{r.checklist === "done" && <span className="ml-1 text-[11px] text-green-700">(already ticked)</span>}</div><div className="text-xs text-gray-500">{r.file}: &ldquo;{r.evidence}&rdquo;</div></li>
              ))}</ul>
            </details>
          )}

          {bid.can_edit && tickable.length > 0 && !check.stale && (
            <div className="flex flex-wrap items-center gap-3">
              <Btn type="button" kind="secondary" disabled={!!busy} onClick={() => confirm(`Tick ${tickable.length} requirement${tickable.length === 1 ? "" : "s"} as ready? Each gets a note saying where it was found in your draft.`) && tick()}>{busy === "tick" ? "Ticking..." : `Tick the ${tickable.length} covered requirement${tickable.length === 1 ? "" : "s"}`}</Btn>
              <span className="text-xs text-gray-500">Only the ones the check could show in your draft.</span>
            </div>
          )}
        </div>
      )}
      <p className="text-[11px] text-gray-400">An AI check can miss things or misread a document. It is a second pair of eyes, not a guarantee: read the buyer&apos;s instructions yourself before you submit.</p>
    </section>
  );
}

/**
 * Everything about a tender's bid: the AI reading, the bid documents and the requirements checklist.
 * Refreshes by itself while the AI is reading.
 */
export function BidSection({ tenderId, onChanged }) {
  const [bid, setBid] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => api(`/api/tenders/${tenderId}/bid`).then(setBid).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [tenderId]); // eslint-disable-line react-hooks/exhaustive-deps
  const reading = ["queued", "reading"].includes(bid?.ai?.status);
  useEffect(() => {
    if (!reading) return undefined;
    const timer = setInterval(() => api(`/api/tenders/${tenderId}/bid`).then((b) => { setBid(b); if (!["queued", "reading"].includes(b.ai.status)) onChanged?.(); }).catch(() => {}), 4000);
    return () => clearInterval(timer);
  }, [reading, tenderId]); // eslint-disable-line react-hooks/exhaustive-deps
  const changed = (b) => { setBid(b); onChanged?.(); };
  const readNow = async () => { setBusy(true); setErr(""); try { changed(await api(`/api/tenders/${tenderId}/ai_read`, { method: "POST" })); } catch (e) { setErr(e.message); } finally { setBusy(false); } };

  if (!bid) return err ? <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{err}</div> : <p className="text-sm text-gray-500">Loading the bid...</p>;
  return (
    <div className="space-y-4">
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{err}</div>}
      <AiFindings bid={bid} busy={busy} onRead={readNow} />
      <GetDocuments bid={bid} setErr={setErr} />
      <BidCosts bid={bid} setErr={setErr} />
      <BidDocuments bid={bid} busy={busy} setBusy={setBusy} onChange={changed} setErr={setErr} />
      <Checklist bid={bid} onChange={changed} setErr={setErr} />
      <Readiness bid={bid} setErr={setErr} />
      <BidCheck bid={bid} onChange={changed} setErr={setErr} />
    </div>
  );
}

/** A tender's bid in a side panel (opened from the Pipeline). */
export function BidPanel({ tender, onClose, onChanged }) {
  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/40" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{tender.title}</h2>
            <p className="text-sm text-gray-500">{[tender.buyer, tender.country, tender.deadline && `closes ${String(tender.deadline).slice(0, 10)}`].filter(Boolean).join(" · ")}
              {tender.url && <> · <a href={safeHref(tender.url)} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">notice &#8599;</a></>}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-black text-2xl leading-none" aria-label="Close">&times;</button>
        </div>
        <BidSection tenderId={tender.id} onChanged={onChanged} />
      </div>
    </div>
  );
}

/**
 * Documents for one task. Whoever the task is assigned to uploads them here; they are kept under Company Documents as well,
 * so they can be reused for other tenders. Anyone who can see the task can open them.
 */
function TaskDocuments({ task }) {
  const input = useRef(null);
  const [docs, setDocs] = useState(null), [kinds, setKinds] = useState([]), [kind, setKind] = useState(""), [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const load = () => api(`/api/tender_tasks/${task.id}/documents`).then(setDocs).catch((e) => setErr(e.message));
  useEffect(() => { load(); api("/api/company-documents").then((x) => setKinds(x.kinds || [])).catch(() => {}); }, [task.id]); // eslint-disable-line react-hooks/exhaustive-deps
  async function upload(e) {
    e.preventDefault();
    const list = [...(input.current?.files || [])];
    if (!list.length) return setErr("Choose a file first.");
    setBusy(true); setErr("");
    try {
      for (const f of list) await sendFile(`/api/tender_tasks/${task.id}/documents?name=${encodeURIComponent(f.name)}${kind ? `&kind=${kind}` : ""}${expires && list.length === 1 ? `&expires=${expires}` : ""}`, f, { explain: true });
      input.current.value = ""; setExpires(""); await load();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <section className="space-y-2 border-t pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-semibold">Documents for this task</h3><a href="/pm/company-documents" className="text-sm text-blue-700 hover:underline">All company documents</a></div>
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2">{err}</div>}
      {task.can_edit && (
        <form onSubmit={upload} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-3 items-end">
          <label className="text-sm text-gray-600 sm:col-span-3">File(s)<input ref={input} type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.txt,.zip" className="mt-1 block w-full text-sm" /></label>
          <Select label="Type" value={kind} onChange={setKind} blank="Let the app work it out" options={kinds.map((k) => ({ v: k.id, l: k.label }))} />
          <label className="text-sm text-gray-600">Expires (optional)<input type="date" className="mt-1 w-full border border-gray-300 rounded-md px-2.5 py-1.5" value={expires} onChange={(e) => setExpires(e.target.value)} /></label>
          <Btn disabled={busy}>{busy ? "Uploading..." : "Upload"}</Btn>
          <p className="text-[11px] text-gray-500 sm:col-span-3">Uploaded documents are also added to Company Documents.</p>
        </form>
      )}
      {docs && !docs.length && <p className="text-sm text-gray-500">No documents uploaded for this task yet.</p>}
      {docs?.length > 0 && (
        <ul className="divide-y rounded-lg border bg-white">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 text-sm">
              <div><div className="font-medium">{d.title || d.name}</div><div className="text-xs text-gray-500">{d.kind_label}{d.expires ? ` · valid to ${d.expires}` : ""} · {size(d.size)} · {when(d.created)}</div></div>
              <button className="text-blue-700 hover:underline" onClick={() => downloadFile({ name: d.name }, `/api/tender_tasks/${task.id}/documents/${d.id}/download`).catch((x) => setErr(x.message))}>Download</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * One task: where the bid stands, the tender's bid (AI reading, documents, checklist), and the progress notes.
 * The person it is assigned to (and whoever assigns tasks) can change it; directors and administrators see it read-only.
 */
export function TaskDetail({ id, onClose, onChanged }) {
  const [t, setT] = useState(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [stage, setStage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => api(`/api/tender_tasks/${id}`).then(setT).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (p) => { setBusy(true); setErr(""); try { setT(await p); onChanged?.(); return true; } catch (e) { setErr(e.message); return false; } finally { setBusy(false); } };

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/40" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{t?.title || "Task"}</h2>
            {t && <p className="text-sm text-gray-500">{t.tender_title}{t.tender_buyer ? ` · ${t.tender_buyer}` : ""} · assigned to <b>{t.assignee_name || t.assignee_email}</b></p>}
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-black text-2xl leading-none" aria-label="Close">&times;</button>
        </div>
        {err && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{err}</div>}
        {!t ? <p className="text-sm text-gray-500">Loading...</p> : (
          <>
            <div className="grid gap-3 sm:grid-cols-3 text-sm">
              <div className="rounded-lg bg-gray-50 p-3"><div className="text-xs text-gray-500">Status</div><b>{STATUS_LABEL[t.status]}</b></div>
              <div className={`rounded-lg p-3 ${t.overdue ? "bg-red-50" : "bg-gray-50"}`}><div className="text-xs text-gray-500">Due</div><b className={t.overdue ? "text-red-700" : ""}>{t.due ? String(t.due).slice(0, 10) : "no date"}{t.overdue ? " (overdue)" : ""}</b></div>
              <div className="rounded-lg bg-gray-50 p-3"><div className="text-xs text-gray-500">Tender closes</div><b>{t.tender_deadline ? String(t.tender_deadline).slice(0, 10) : "not listed"}</b></div>
            </div>

            <section className="space-y-2">
              <h3 className="font-semibold">Where the bid stands</h3>
              <StageSteps stage={t.stage} />
              <ProgressCell task={t} />
            </section>

            <BidSection tenderId={t.tender} onChanged={() => { load(); onChanged?.(); }} />

            <TaskDocuments task={t} />

            <section className="space-y-2">
              <h3 className="font-semibold">Progress notes</h3>
              {t.can_edit && (
                <form className="space-y-2 rounded-lg border p-3" onSubmit={async (e) => { e.preventDefault(); if (await run(api(`/api/tender_tasks/${t.id}/updates`, { method: "POST", body: { body: note, stage: stage || undefined } }))) { setNote(""); setStage(""); } }}>
                  <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full rounded-md border border-gray-300 p-2 text-sm" placeholder="What has happened? e.g. Bought the bid documents; site visit booked for Tuesday." />
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="flex-1 min-w-[14rem]"><Select label="Move the bid to (optional)" value={stage} blank="Keep the current stage" onChange={setStage} options={STAGES.map(([v, l]) => ({ v, l }))} /></div>
                    <Btn disabled={busy || (!note.trim() && !stage)}>Post update</Btn>
                  </div>
                </form>
              )}
              {!t.updates.length ? <p className="text-sm text-gray-500">No progress notes yet.</p> : (
                <ul className="space-y-2">
                  {t.updates.map((u) => (
                    <li key={u.id} className="rounded-lg bg-gray-50 p-3 text-sm"><div className="whitespace-pre-wrap">{u.body}</div><div className="mt-1 text-[11px] text-gray-500">{u.by_name || u.by_email || "someone"} · {when(u.created)}</div></li>
                  ))}
                </ul>
              )}
            </section>
            {!t.can_edit && <p className="text-xs text-gray-500">You can see this task because you oversee company work or are copied on it. Only the person it is assigned to, or whoever assigns tasks, can post progress.</p>}
          </>
        )}
      </div>
    </div>
  );
}
