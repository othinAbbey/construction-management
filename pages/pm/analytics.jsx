import { useState } from "react";
import { Btn, Empty, Shell, Table } from "../../components/pm/ui";
import { api, useApi, when } from "../../lib/pm";
import { TOOLS } from "../../lib/analytics";

const Num = ({ n }) => <span className="tabular-nums">{Number(n).toLocaleString("en-GB")}</span>;
const Card = ({ label, value, note }) => (
  <div className="bg-white border rounded-xl p-4"><div className="text-xs uppercase tracking-wide text-gray-500">{label}</div><div className="text-2xl font-bold mt-1"><Num n={value} /></div>{note && <div className="text-xs text-gray-500 mt-1">{note}</div>}</div>
);

/** The Buildsuite360 team's view of how the product is used and what has crashed. Counts only: no names, no contents. */
export default function Analytics() {
  const [days, setDays] = useState(30), [busy, setBusy] = useState(""), [err, setErr] = useState("");
  const usage = useApi(`/api/analytics/usage?days=${days}`), errors = useApi("/api/analytics/errors");
  const r = usage.data, crashes = errors.data;
  const total = r?.events.reduce((a, e) => a + e.total, 0) || 0;
  async function clear(id) {
    setErr(""); setBusy(id);
    try { await api(`/api/analytics/errors/${id}`, { method: "DELETE" }); await errors.reload(); } catch (e) { setErr(e.message); } finally { setBusy(""); }
  }
  return (
    <Shell title="Analytics" error={usage.error || errors.error}>
      <p className="text-sm text-gray-600 -mt-2">How the product is used, counted on our own server: how often each feature was used by how many companies. No names, no contents. Only the Buildsuite360 team sees this page.</p>
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{err}</div>}

      <div className="flex items-center gap-2 text-sm"><span className="text-gray-600">Period</span>
        {[7, 30, 90].map((d) => <button key={d} onClick={() => setDays(d)} className={`rounded-md border px-3 py-1.5 ${days === d ? "bg-gray-900 text-white" : "bg-white"}`}>{d} days</button>)}
      </div>

      {!r ? <p className="text-sm text-gray-500">Loading...</p> : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card label="Companies" value={r.growth.companies_total} note={`${r.growth.new_companies.reduce((a, x) => a + x.count, 0)} new in ${r.days} days`} />
            <Card label="People" value={r.growth.users_total} note={`${r.growth.new_users.reduce((a, x) => a + x.count, 0)} new in ${r.days} days`} />
            <Card label="Actions counted" value={total} note={`in ${r.days} days`} />
            <Card label="Active companies today" value={r.daily.at(-1)?.day === new Date().toISOString().slice(0, 10) ? r.daily.at(-1).companies : 0} />
          </div>
          {!r.counting.usage && <div className="text-sm text-yellow-800 bg-yellow-50 border border-yellow-200 rounded-lg p-3">Feature counting is switched off on the server (USAGE_ANALYTICS=false).</div>}

          <h2 className="text-lg font-semibold">Feature use</h2>
          {r.events.length === 0 ? <Empty>Nothing counted in this period yet.</Empty> : (
            <Table head={["Feature", "Times used", "Companies"]}>
              {r.events.map((e) => <tr key={e.event} className="border-t"><td className="p-2.5">{e.label}</td><td className="p-2.5"><Num n={e.total} /></td><td className="p-2.5"><Num n={e.companies} /></td></tr>)}
            </Table>
          )}

          <h2 className="text-lg font-semibold">Day by day</h2>
          {r.daily.length === 0 ? <Empty>No activity counted yet.</Empty> : (
            <Table head={["Day", "Actions", "Active companies"]}>
              {[...r.daily].reverse().map((d) => <tr key={d.day} className="border-t"><td className="p-2.5">{d.day}</td><td className="p-2.5"><Num n={d.actions} /></td><td className="p-2.5"><Num n={d.companies} /></td></tr>)}
            </Table>
          )}
        </>
      )}

      <h2 className="text-lg font-semibold">Crashes</h2>
      <p className="text-sm text-gray-600 -mt-2">Reported by browsers and by the server, scrubbed of emails, tokens, numbers and query strings. The same crash is one line with a count. Clear a line once it is fixed.</p>
      {!crashes ? null : crashes.length === 0 ? <Empty>No crashes reported. 🎉</Empty> : (
        <Table head={["What broke", "Where", "Times", "Last seen", ""]}>
          {crashes.map((c) => (
            <tr key={c.id} className="border-t align-top">
              <td className="p-2.5 min-w-[16rem]"><div className="font-medium break-words">{c.message}</div>{c.stack && <details className="text-xs text-gray-600"><summary className="cursor-pointer">Where in the code</summary><pre className="whitespace-pre-wrap break-words">{c.stack}</pre></details>}</td>
              <td className="p-2.5 whitespace-nowrap">{c.source === "server" ? "Server" : "Browser"}<div className="text-xs text-gray-500">{c.path || "-"}</div></td>
              <td className="p-2.5"><Num n={c.n} /></td>
              <td className="p-2.5 whitespace-nowrap">{when(c.last_seen)}</td>
              <td className="p-2.5"><Btn kind="secondary" disabled={busy === c.id} onClick={() => clear(c.id)}>Clear</Btn></td>
            </tr>
          ))}
        </Table>
      )}

      <h2 className="text-lg font-semibold">Outside tools on the website</h2>
      <p className="text-sm text-gray-600 -mt-2">Each runs only for visitors who agreed to it in the cookie notice, and is told only page shapes and two fixed events (sign_up, contact_submit). They are switched on by settings on Netlify; see README.</p>
      {TOOLS.length === 0 ? <Empty>No outside tool is switched on.</Empty> : (
        <Table head={["Tool", "Kind", "What it does"]}>
          {TOOLS.map((t) => <tr key={t.id} className="border-t"><td className="p-2.5 font-medium">{t.name}</td><td className="p-2.5">Visit statistics</td><td className="p-2.5 text-gray-600">{t.what}</td></tr>)}
        </Table>
      )}
    </Shell>
  );
}
