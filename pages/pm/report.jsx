import { useEffect, useMemo, useState } from "react";
import { Bar, Btn, Card, Field, Health, Panel, Select, Shell } from "../../components/pm/ui";
import { API, getToken, money, today, useApi, usePM } from "../../lib/pm";

/**
 * Progress report: one project, one period (a week by default), ready to print or save as a PDF for the client or the office.
 * Everything in it comes from what the team already recorded (daily logs, issues, tasks, costs, photos). The project-wide figures
 * (progress, time elapsed, budget used, forecast, health) are the SAME ones the Project Summary page shows, so the two never disagree.
 */
const DAY = 86400000;
const addDays = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);
const dayText = (d) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-");
const shortDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const sum = (rows, f) => rows.reduce((n, r) => n + Number(f(r) || 0), 0);
const SEV = { high: "text-red-700", medium: "text-amber-700", low: "text-gray-600" };

/** A progress photo, fetched with the sign-in (the file endpoint needs it) and shown once it arrives. */
function Photo({ f }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let url, live = true;
    fetch(`${API}/api/files/${f.id}/download`, { headers: { authorization: `Bearer ${getToken()}` } })
      .then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { url = URL.createObjectURL(b); if (live) setSrc(url); }).catch(() => {});
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [f.id]);
  return (
    <figure className="break-inside-avoid">
      {src ? <img src={src} alt={f.note || f.name} className="w-full aspect-[4/3] object-cover rounded-lg border" /> : <div className="w-full aspect-[4/3] rounded-lg border bg-gray-100 text-xs text-gray-400 flex items-center justify-center">Loading photo...</div>}
      <figcaption className="mt-1 text-xs text-gray-600">{f.note || f.name} <span className="text-gray-400">· {dayText(f.created)}</span></figcaption>
    </figure>
  );
}

const Row = ({ label, children, strong }) => <div className="flex justify-between gap-3 py-1"><span className="text-gray-600">{label}</span><span className={strong ? "font-bold" : "font-medium"}>{children}</span></div>;

export default function Report() {
  const { d, ready, error, user } = usePM();
  const [pid, setPid] = useState("");
  const [to, setTo] = useState(today());
  const [from, setFrom] = useState(addDays(today(), -6));
  const project = d.projects.find((p) => p.id === pid) || null;
  const files = useApi(pid ? `/api/files?project=${pid}` : null, [pid]);
  const sum_ = useApi(pid ? `/api/projects/${pid}/summary` : null, [pid]);       // the figures the Project Summary page shows
  useEffect(() => { if (!pid && d.projects.length) setPid(d.projects[0].id); }, [d.projects, pid]);

  const r = useMemo(() => {
    if (!project || !sum_.data) return null;
    const s = sum_.data, inP = (x) => !!x && x >= from && x <= to;
    const len = Math.max(1, daysBetween(from, to) + 1), pFrom = addDays(from, -len), pTo = addDays(from, -1);
    const costs = d.costs.filter((c) => c.project === pid);
    const costsIn = costs.filter((c) => inP(c.date)).sort((a, b) => a.date.localeCompare(b.date));
    const spentIn = sum(costsIn, (c) => c.amount), spentBefore = sum(costs.filter((c) => c.date && c.date >= pFrom && c.date <= pTo), (c) => c.amount);
    const cat = (c) => c.category || "Uncategorised";
    const allCats = Object.fromEntries((s.budget.by_category || []).map((c) => [c.category, Number(c.amount)]));
    const inCats = {}; for (const c of costsIn) inCats[cat(c)] = (inCats[cat(c)] || 0) + Number(c.amount || 0);
    const categories = [...new Set([...Object.keys(allCats), ...Object.keys(inCats)])].map((k) => ({ category: k, total: allCats[k] || 0, period: inCats[k] || 0 })).sort((a, b) => b.total - a.total);
    const suppliers = Object.entries(costsIn.reduce((m, c) => { const k = c.supplier || "No supplier recorded"; m[k] = (m[k] || 0) + Number(c.amount || 0); return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
    // spend in the 8 weeks up to the end of the period, oldest first
    const weeks = Array.from({ length: 8 }, (_, i) => { const end = addDays(to, -7 * (7 - i)), start = addDays(end, -6); return { end, start, amount: sum(costs.filter((c) => c.date && c.date >= start && c.date <= end), (c) => c.amount) }; });
    const logs = d.logs.filter((l) => l.project === pid && inP(l.date)).sort((a, b) => a.date.localeCompare(b.date));
    const tasks = d.tasks.filter((t) => t.project === pid), issues = d.issues.filter((i) => i.project === pid);
    const open = issues.filter((i) => i.status !== "closed");
    const photosAll = (files.data || []).filter((f) => f.category === "Photos" && inP(String(f.created).slice(0, 10)));
    return {
      s, costsIn, spentIn, spentBefore, categories, suppliers, weeks, maxWeek: Math.max(1, ...weeks.map((w) => w.amount)), len, pFrom, pTo, logs,
      workerDays: sum(logs, (l) => l.workers), avgWorkers: logs.filter((l) => l.workers != null).length ? Math.round(sum(logs, (l) => l.workers) / logs.filter((l) => l.workers != null).length) : null,
      weatherDays: logs.filter((l) => /rain|stopped/i.test(l.weather || "")).length, delayDays: logs.filter((l) => l.delays).length, safety: logs.filter((l) => l.safety).length,
      open, raised: issues.filter((i) => i.created && inP(String(i.created).slice(0, 10))), issueCost: sum(open, (i) => i.cost), costedIssues: open.filter((i) => Number(i.cost) > 0).length,
      overdue: tasks.filter((t) => t.status !== "done" && t.due && t.due < to).sort((a, b) => a.due.localeCompare(b.due)),
      next: tasks.filter((t) => t.status !== "done" && t.due && t.due >= to && t.due <= addDays(to, 14)).sort((a, b) => a.due.localeCompare(b.due)),
      photos: photosAll.slice(0, 12), photoTotal: photosAll.length,
    };
  }, [d, pid, project, from, to, files.data, sum_.data]);

  const b = r?.s.budget, sc = r?.s.schedule, budget = b?.budget || 0;
  const over = b && budget ? b.spent - budget : 0, forecastOver = b?.forecast && budget ? b.forecast - budget : null;
  const change = r && r.spentBefore > 0 ? Math.round(((r.spentIn - r.spentBefore) / r.spentBefore) * 100) : null;
  const verdict = !b ? "" : !budget ? "No budget is set for this project: add one under Projects to track spending against it."
    : over > 0 ? `Over budget: ${money(over)} more has been spent than the budget allows.`
    : b.forecast === null ? "A cost forecast needs at least one task marked done."
    : forecastOver > 0 ? `At the current rate of progress the project is forecast to finish about ${money(forecastOver)} (${Math.round((forecastOver / budget) * 100)}%) over budget.`
    : `Forecast to finish within budget, with about ${money(budget - b.forecast)} to spare.`;
  const verdictTone = over > 0 || forecastOver > 0 ? "text-red-700" : "text-green-700";

  return (
    <Shell title="Progress Report" error={error || sum_.error}>
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <div className="w-64"><Select label="Project" value={pid} blank={null} onChange={setPid} options={d.projects.map((p) => ({ v: p.id, l: p.name }))} /></div>
        <Field label="From" type="date" value={from} onChange={setFrom} />
        <Field label="To" type="date" value={to} onChange={setTo} />
        <Btn kind="secondary" onClick={() => { setTo(today()); setFrom(addDays(today(), -6)); }}>Last 7 days</Btn>
        <Btn kind="secondary" onClick={() => { setTo(today()); setFrom(addDays(today(), -29)); }}>Last 30 days</Btn>
        <Btn onClick={() => window.print()} disabled={!project}>Print / save as PDF</Btn>
      </div>
      {ready && !d.projects.length && <p className="text-sm text-gray-600">Add a project first.</p>}

      {project && r && (
        <article className="space-y-5 bg-white print:bg-transparent border print:border-0 rounded-xl print:rounded-none p-5 print:p-0 [print-color-adjust:exact] [-webkit-print-color-adjust:exact]">
          <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-500">{user?.organization?.name || "Progress report"}</div>
              <h2 className="text-2xl font-bold text-gray-900">{project.name}</h2>
              <div className="text-sm text-gray-600">{[project.client && `Client: ${project.client}`, project.location, project.manager && `PM: ${project.manager}`].filter(Boolean).join(" · ")}</div>
            </div>
            <div className="text-right text-sm text-gray-600"><div className="font-semibold text-gray-900">Progress report</div><div>{dayText(from)} to {dayText(to)}</div><div className="text-xs">Prepared {dayText(today())}</div><div className="mt-1"><Health level={r.s.health} /></div></div>
          </header>
          {r.s.reasons.length > 0 && <ul className="list-disc pl-5 text-sm text-gray-700">{r.s.reasons.map((x) => <li key={x}>{x}</li>)}</ul>}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card label="Tasks done" value={sc.progress_pct === null ? "-" : `${sc.progress_pct}%`} sub={`${r.s.tasks.done} of ${r.s.tasks.total} tasks${r.s.tasks.doing ? `, ${r.s.tasks.doing} under way` : ""}`} />
            <Card label="Time elapsed" value={sc.elapsed_pct === null ? "-" : `${sc.elapsed_pct}%`} sub={sc.days_left === null ? "set start and finish dates" : sc.days_left >= 0 ? `${sc.days_left} days left` : `${-sc.days_left} days past the finish date`} />
            <Card label="Budget used" value={b.used_pct === null ? "-" : `${b.used_pct}%`} sub={`${money(b.spent)} of ${money(budget)}`} tone={over > 0 ? "text-red-700" : undefined} />
            <Card label="Forecast at completion" value={b.forecast === null ? "-" : money(b.forecast)} sub={forecastOver === null ? "needs a budget and a finished task" : forecastOver > 0 ? `${money(forecastOver)} over budget` : "within budget"} tone={forecastOver > 0 ? "text-red-700" : undefined} />
          </div>

          <Panel title="Budget and costs" className="break-inside-avoid space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3 text-sm">
                <div><div className="flex justify-between"><span>Budget used</span><span>{b.used_pct ?? "-"}%</span></div><Bar pct={b.used_pct || 0} color={over > 0 ? "bg-red-500" : "bg-yellow-500"} /></div>
                <div><div className="flex justify-between"><span>Tasks done</span><span>{sc.progress_pct ?? "-"}%</span></div><Bar pct={sc.progress_pct || 0} color="bg-green-500" /></div>
                <div><div className="flex justify-between"><span>Time elapsed</span><span>{sc.elapsed_pct ?? "-"}%</span></div><Bar pct={sc.elapsed_pct || 0} color="bg-gray-500" /></div>
                <p className={`font-medium ${budget ? verdictTone : "text-gray-600"}`}>{verdict}</p>
              </div>
              <div className="text-sm divide-y">
                <Row label="Budget">{budget ? money(budget) : "not set"}</Row>
                <Row label="Spent to date">{money(b.spent)}</Row>
                <Row label="Remaining" strong>{budget ? <span className={b.remaining < 0 ? "text-red-700" : ""}>{money(b.remaining)}</span> : "-"}</Row>
                <Row label={`Spent ${dayText(from)} to ${dayText(to)}`}>{money(r.spentIn)}{change !== null && <span className={`ml-2 text-xs ${change > 0 ? "text-amber-700" : "text-green-700"}`}>{change > 0 ? "▲" : change < 0 ? "▼" : ""} {Math.abs(change)}% vs the {r.len} days before</span>}</Row>
                {r.issueCost > 0 && <Row label={`Estimated cost of ${r.costedIssues} open issue${r.costedIssues === 1 ? "" : "s"}`}>{money(r.issueCost)}</Row>}
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold text-gray-700 mb-1">Spending by week (8 weeks to {dayText(to)})</div>
              <div className="flex items-end gap-2 h-28">
                {r.weeks.map((w) => (
                  <div key={w.end} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
                    <div className="text-[10px] text-gray-500 leading-none mb-0.5 truncate max-w-full">{w.amount ? money(w.amount) : ""}</div>
                    <div className={`w-full rounded-t ${w.end === to ? "bg-yellow-500" : "bg-gray-400"}`} style={{ height: `${Math.max(w.amount ? 4 : 1, (w.amount / r.maxWeek) * 78)}%` }} />
                    <div className="text-[10px] text-gray-500 mt-1">{shortDay(w.end)}</div>
                  </div>
                ))}
              </div>
            </div>

            {r.categories.length > 0 && (
              <table className="w-full text-sm">
                <thead className="text-left text-gray-500"><tr><th className="py-1">Where the money went</th><th className="text-right">This period</th><th className="text-right">To date</th><th className="text-right w-16">Share</th></tr></thead>
                <tbody>{r.categories.map((c) => (
                  <tr key={c.category} className="border-t"><td className="py-1.5">{c.category}</td><td className="text-right">{c.period ? money(c.period) : "-"}</td><td className="text-right">{money(c.total)}</td><td className="text-right text-gray-500">{b.spent ? `${Math.round((c.total / b.spent) * 100)}%` : "-"}</td></tr>
                ))}</tbody>
              </table>
            )}

            {r.costsIn.length > 0 && (
              <table className="w-full text-sm">
                <thead className="text-left text-gray-500"><tr><th className="py-1">Costs this period</th><th>Category</th><th>Supplier</th><th className="text-right">Amount</th></tr></thead>
                <tbody>{r.costsIn.map((c) => (
                  <tr key={c.id} className="border-t break-inside-avoid"><td className="py-1.5">{c.item}<div className="text-xs text-gray-400">{dayText(c.date)}</div></td><td>{c.category || "-"}</td><td>{c.supplier || "-"}</td><td className="text-right">{money(c.amount)}</td></tr>
                ))}<tr className="border-t font-bold"><td className="py-1.5" colSpan={3}>Total this period</td><td className="text-right">{money(r.spentIn)}</td></tr></tbody>
              </table>
            )}
            {r.suppliers.length > 1 && <p className="text-xs text-gray-500">Biggest suppliers this period: {r.suppliers.map(([n, v]) => `${n} (${money(v)})`).join(", ")}.</p>}
            {!r.costsIn.length && <p className="text-sm text-gray-500">No costs were recorded in this period.</p>}
          </Panel>

          <div className="grid lg:grid-cols-2 gap-4">
            <Panel title="Schedule" className="break-inside-avoid">
              <div className="text-sm divide-y">
                <Row label="Planned start">{dayText(project.start)}</Row>
                <Row label="Planned finish">{dayText(project.end)}</Row>
                <Row label="Time elapsed">{sc.elapsed_pct === null ? "-" : `${sc.elapsed_pct}%`}</Row>
                <Row label="Tasks done">{sc.progress_pct === null ? "-" : `${sc.progress_pct}%`}</Row>
                <Row label="Tasks past their due date"><span className={r.s.tasks.overdue ? "text-red-700" : ""}>{r.s.tasks.overdue}</span></Row>
              </div>
              {sc.behind_pct > 0 && <p className="mt-2 text-sm text-amber-700">Progress is {sc.behind_pct} points behind the calendar.</p>}
            </Panel>
            <Panel title="On site this period" className="break-inside-avoid">
              <div className="text-sm divide-y">
                <Row label="Days logged">{r.logs.length} of {r.len}</Row>
                <Row label="Worker-days">{r.workerDays || "-"}{r.avgWorkers !== null && <span className="text-gray-500 font-normal"> (about {r.avgWorkers} a day)</span>}</Row>
                <Row label="Days lost to rain or weather">{r.weatherDays}</Row>
                <Row label="Days with delays reported"><span className={r.delayDays ? "text-amber-700" : ""}>{r.delayDays}</span></Row>
                <Row label="Safety incidents reported"><span className={r.safety ? "text-red-700" : ""}>{r.safety}</span></Row>
              </div>
            </Panel>
          </div>

          <Panel title="Work done" className="break-inside-avoid">
            {!r.logs.length ? <p className="text-sm text-gray-500">No daily logs in this period.</p> : (
              <table className="w-full text-sm"><thead className="text-left text-gray-500"><tr><th className="py-1 pr-3">Date</th><th className="pr-3">Weather</th><th className="pr-3 text-right">Workers</th><th>Work done</th></tr></thead>
                <tbody>{r.logs.map((l) => (
                  <tr key={l.id} className="border-t align-top break-inside-avoid"><td className="py-1.5 pr-3 whitespace-nowrap">{dayText(l.date)}</td><td className="pr-3">{l.weather || "-"}</td><td className="pr-3 text-right">{l.workers ?? "-"}</td>
                    <td>{l.work}{l.delays && <div className="text-amber-700">Delay: {l.delays}</div>}{l.safety && <div className="text-red-700">Safety: {l.safety}</div>}{l.visitors && <div className="text-gray-500">Visitors: {l.visitors}</div>}</td></tr>
                ))}</tbody></table>
            )}
          </Panel>

          {r.photos.length > 0 && (
            <Panel title={`Progress photos${r.photoTotal > r.photos.length ? ` (showing ${r.photos.length} of ${r.photoTotal})` : ""}`}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{r.photos.map((f) => <Photo key={f.id} f={f} />)}</div>
            </Panel>
          )}

          <div className="grid lg:grid-cols-2 gap-4">
            <Panel title="Open issues" className="break-inside-avoid">
              {!r.open.length ? <p className="text-sm text-gray-500">None.</p> : (
                <ul className="space-y-1.5 text-sm">{r.open.map((i) => <li key={i.id}><b className={SEV[i.severity] || ""}>{i.severity ? `${i.severity[0].toUpperCase()}${i.severity.slice(1)}: ` : ""}</b>{i.title}{i.due && <span className="text-gray-500"> · due {dayText(i.due)}</span>}{i.owner && <span className="text-gray-500"> · {i.owner}</span>}{Number(i.cost) > 0 && <span className="text-gray-500"> · est. {money(i.cost)}</span>}</li>)}</ul>
              )}
            </Panel>
            <Panel title="Looking ahead (next 14 days)" className="break-inside-avoid">
              {r.overdue.length > 0 && <div className="mb-2 text-sm"><div className="font-semibold text-red-700">Behind schedule</div><ul className="list-disc pl-5">{r.overdue.map((t) => <li key={t.id}>{t.title} <span className="text-gray-500">(was due {dayText(t.due)})</span></li>)}</ul></div>}
              {!r.next.length && !r.overdue.length ? <p className="text-sm text-gray-500">No tasks due.</p> : r.next.length > 0 && <ul className="list-disc pl-5 text-sm">{r.next.map((t) => <li key={t.id}>{t.title} <span className="text-gray-500">(due {dayText(t.due)}{t.assignee ? `, ${t.assignee}` : ""})</span></li>)}</ul>}
            </Panel>
          </div>
        </article>
      )}
    </Shell>
  );
}
