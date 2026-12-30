import { useEffect, useRef, useState } from "react";
import posthog from "posthog-js";
import { Btn, Field, Select } from "./ui";
import { api, money, sendFile, today, uploadFile } from "../../lib/pm";
import { shrinkPhoto } from "../../lib/siteQueue";

const CATEGORIES = ["Materials", "Labour", "Equipment", "Subcontractor", "Transport", "Permits", "Other"];   // the same list as Budget & Costs

/**
 * Add a cost from a photo of a receipt: the AI reads it into a DRAFT, the person checks every field, and only then is the cost
 * saved (and the photo kept with the project's documents as an Invoice). Used on the Budget & Costs page.
 */
export default function ReceiptReader({ projects, projectId, onSaved }) {
  const input = useRef(null);
  const [file, setFile] = useState(null), [preview, setPreview] = useState("");
  const [draft, setDraft] = useState(null), [warnings, setWarnings] = useState([]), [dup, setDup] = useState(null);
  const [busy, setBusy] = useState(""), [err, setErr] = useState("");
  useEffect(() => { if (!file) { setPreview(""); return undefined; } const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }, [file]);
  const set = (k) => (v) => setDraft((x) => ({ ...x, [k]: v }));
  const reset = () => { setFile(null); setDraft(null); setWarnings([]); setDup(null); setErr(""); if (input.current) input.current.value = ""; };

  async function pick(f) {
    if (!f) return;
    setErr(""); setBusy("reading"); setDraft(null);
    try {
      const small = await shrinkPhoto(f), named = new File([small], f.name || "receipt.jpg", { type: small.type || f.type });
      setFile(named);
      const project = draft?.project || projectId || (projects.length === 1 ? projects[0].id : "");
      const r = await sendFile(`/api/site/receipts${project ? `?project=${project}` : ""}`, named, { explain: true });
      setDraft({ project, item: r.receipt.item || "", amount: r.receipt.amount ?? "", category: r.receipt.category, supplier: r.receipt.supplier || "", date: r.receipt.date });
      setWarnings(r.warnings); setDup(r.possible_duplicate);
    } catch (e) { setErr(e.message); } finally { setBusy(""); }
  }
  async function save(e) {
    e.preventDefault(); setErr("");
    if (!draft.project) return setErr("Choose the project.");
    if (!(Number(draft.amount) > 0)) return setErr("Enter the amount (more than zero).");
    setBusy("saving");
    try {
      const row = await api("/api/costs", { method: "POST", body: { project: draft.project, item: draft.item, amount: Number(draft.amount), category: draft.category, supplier: draft.supplier || undefined, date: draft.date || undefined } });
      posthog.capture("cost_recorded", { source: "receipt", category: draft.category });
      onSaved?.(row);
      try { await uploadFile(draft.project, file, "Invoices", `Receipt: ${draft.item} (${Number(draft.amount).toLocaleString()})`); }
      catch (x) { setErr(`The cost was saved, but the receipt photo could not be kept (${x.message}). Add it under Documents.`); setBusy(""); setDraft(null); return; }
      reset();
    } catch (x) { setErr(x.message); } finally { setBusy(""); }
  }

  return (
    <div className="rounded-xl border border-dashed border-yellow-400 bg-yellow-50/50 p-3 text-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-gray-700"><b>Have a receipt?</b> Take a photo and the AI fills in the cost for you to check.</span>
        <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        <Btn type="button" disabled={!!busy} onClick={() => input.current?.click()}>{busy === "reading" ? "Reading the receipt..." : "Add from a receipt photo"}</Btn>
      </div>
      {err && <div className="rounded border border-red-200 bg-red-50 p-2 text-red-700">{err}</div>}
      {draft && (
        <form onSubmit={save} className="space-y-3 rounded-lg border bg-white p-3">
          <div className="font-semibold text-gray-800">Check this before saving</div>
          {warnings.length > 0 && <ul className="list-disc space-y-0.5 rounded border border-amber-200 bg-amber-50 py-2 pl-7 pr-2 text-amber-900">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          <div className="grid gap-3 md:grid-cols-[160px_1fr]">
            {preview && file?.type.startsWith("image/") ? <img src={preview} alt="The receipt" className="max-h-56 w-full rounded border object-contain md:max-h-64" /> : <div className="rounded border bg-gray-50 p-3 text-xs text-gray-500">{file?.name}</div>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Project" required value={draft.project} blank="Choose the project" onChange={set("project")} options={projects.map((p) => ({ v: p.id, l: p.name }))} />
              <Select label="Category" value={draft.category} blank={null} onChange={set("category")} options={CATEGORIES.map((c) => ({ v: c, l: c }))} />
              <div className="sm:col-span-2"><Field label="What was bought" required value={draft.item} onChange={set("item")} maxLength={150} /></div>
              <Field label="Amount (UGX)" type="number" required min="0" step="any" value={draft.amount} onChange={set("amount")} />
              <Field label="Date" type="date" value={draft.date} onChange={set("date")} />
              <div className="sm:col-span-2"><Field label="Paid to (supplier)" value={draft.supplier} onChange={set("supplier")} maxLength={120} /></div>
            </div>
          </div>
          {dup && <p className="text-xs text-amber-800">Already recorded? &ldquo;{dup.item}&rdquo; for {money(dup.amount)} on {dup.date}.</p>}
          <div className="flex gap-2"><Btn disabled={!!busy}>{busy === "saving" ? "Saving..." : "Save the cost"}</Btn><Btn kind="secondary" type="button" disabled={!!busy} onClick={reset}>Discard</Btn></div>
          <p className="text-xs text-gray-500">The receipt photo is kept with the project&apos;s documents under Invoices.</p>
        </form>
      )}
    </div>
  );
}
