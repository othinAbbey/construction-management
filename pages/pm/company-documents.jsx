import { useEffect, useRef, useState } from "react";
import { Btn, Empty, Panel, Select, Shell, Table } from "../../components/pm/ui";
import { api, can, downloadFile, getUser, sendFile, size, useApi } from "../../lib/pm";

/**
 * The company's standing documents (registration, licence, tax clearance, accounts, CVs...), uploaded once and reused for every tender.
 * When a tender's requirements are known, the Tenders page compares them with this library and says how ready the company is.
 */
export default function CompanyDocuments() {
  const lib = useApi("/api/company-documents");
  const [kind, setKind] = useState(""), [expires, setExpires] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState("");
  const [canWrite, setCanWrite] = useState(false);
  const input = useRef(null);
  useEffect(() => setCanWrite(can(getUser(), "tenders:write")), []);
  const docs = lib.data?.documents || [], kinds = lib.data?.kinds || [];

  async function upload(e) {
    e.preventDefault();
    const list = [...(input.current?.files || [])];
    if (!list.length) return setErr("Choose a file first.");
    setBusy(true); setErr(""); setDone("");
    try {
      for (const f of list) {
        const qs = `name=${encodeURIComponent(f.name)}${kind ? `&kind=${kind}` : ""}${expires && list.length === 1 ? `&expires=${expires}` : ""}`;
        await sendFile(`/api/company-documents?${qs}`, f, { explain: true });
      }
      input.current.value = ""; setExpires(""); setDone(`${list.length} document${list.length === 1 ? "" : "s"} added. Check the type and expiry date below.`);
      await lib.reload();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const change = async (d, patch) => { setErr(""); try { await api(`/api/company-documents/${d.id}`, { method: "PATCH", body: patch }); await lib.reload(); } catch (x) { setErr(x.message); } };
  const remove = async (d) => { if (!confirm(`Remove ${d.title || d.name}?`)) return; setErr(""); try { await api(`/api/company-documents/${d.id}`, { method: "DELETE" }); await lib.reload(); } catch (x) { setErr(x.message); } };
  const today = new Date().toISOString().slice(0, 10);

  return (
    <Shell title="Company Documents" error={err || lib.error}>
      <p className="text-sm text-gray-600 max-w-3xl">Keep the papers most tenders ask for here: registration, trading licence, tax clearance, audited accounts, CVs, past projects. Upload each once. When a tender&apos;s requirements are known, the Tenders page compares them with these documents and tells you how ready the company is, and what to renew or get.</p>
      {done && <div className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg p-3">{done}</div>}
      {lib.data?.expiring?.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <b>Check these dates:</b> {lib.data.expiring.map((d) => (d.left < 0 ? `${d.name} expired on ${d.expires}` : `${d.name} expires on ${d.expires}`)).join("; ")}.
        </div>
      )}
      {canWrite && (
        <Panel title="Add documents">
          <form onSubmit={upload} className="grid gap-3 sm:grid-cols-4 items-end">
            <label className="text-sm text-gray-600 sm:col-span-2">File(s)<input ref={input} type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.txt,.zip" className="mt-1 block w-full text-sm" /></label>
            <Select label="Type" value={kind} onChange={setKind} blank="Let the app work it out" options={kinds.map((k) => ({ v: k.id, l: k.label }))} />
            <label className="text-sm text-gray-600">Expires (optional)<input type="date" className="mt-1 w-full border border-gray-300 rounded-md px-2.5 py-1.5" value={expires} onChange={(e) => setExpires(e.target.value)} /></label>
            <div className="sm:col-span-4"><Btn disabled={busy}>{busy ? "Uploading and reading..." : "Upload"}</Btn> <span className="ml-2 text-xs text-gray-500">PDF, photos, Word or Excel. When the AI is on it reads each file and fills in the type and expiry date for you to confirm.</span></div>
          </form>
        </Panel>
      )}
      {lib.data && !docs.length && <Empty>No documents yet. Start with your certificate of registration, trading licence and tax clearance.</Empty>}
      {docs.length > 0 && (
        <Table head={["Document", "Type", "Expires", "Size", ""]}>
          {docs.map((d) => (
            <tr key={d.id} className="border-t align-top">
              <td className="p-2.5">
                <div className="font-medium">{d.title || d.name}</div>
                <div className="text-xs text-gray-500">{d.title ? `${d.name} · ` : ""}{d.issuer ? `issued by ${d.issuer}` : ""}</div>
                {d.summary && <div className="mt-0.5 text-xs text-gray-600">{d.summary}</div>}
                {d.task_title && <div className="mt-0.5 text-[11px] text-blue-700">Uploaded for the task: {d.task_title}</div>}
                {d.classified_by === "ai" && <div className="mt-0.5 text-[11px] text-amber-700">Filled in by the AI: please check the type and date.</div>}
              </td>
              <td className="p-2.5">{canWrite ? <select aria-label="Type" className="border border-gray-300 rounded-md px-1.5 py-1 text-sm max-w-[16rem]" value={d.kind} onChange={(e) => change(d, { kind: e.target.value })}>{kinds.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select> : d.kind_label}</td>
              <td className="p-2.5 whitespace-nowrap">
                {canWrite ? <input type="date" aria-label="Expires" className="border border-gray-300 rounded-md px-1.5 py-1 text-sm" defaultValue={d.expires || ""} onBlur={(e) => e.target.value !== (d.expires || "") && change(d, { expires: e.target.value })} /> : d.expires || "-"}
                {d.expires && d.expires < today && <div className="text-[11px] font-semibold text-red-700">Expired</div>}
              </td>
              <td className="p-2.5 whitespace-nowrap text-gray-600">{size(d.size)}</td>
              <td className="p-2.5 whitespace-nowrap">
                <button className="text-blue-700 hover:underline mr-3" onClick={() => downloadFile({ name: d.name }, `/api/company-documents/${d.id}/download`).catch((x) => setErr(x.message))}>Download</button>
                {canWrite && <button className="text-red-700 hover:underline" onClick={() => remove(d)}>Remove</button>}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Shell>
  );
}
