import { useEffect, useState } from "react";
import { Btn, Field, Panel, Select, Shell } from "../../components/pm/ui";
import { api, can, getUser, useApi } from "../../lib/pm";

/**
 * Reminders: ones you set (here, or by asking the assistant), and the automatic ones for bid deadlines.
 * Times are Kampala time. How you are told (email, text) is chosen under Team & Security.
 */
const when = (iso) => new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Kampala", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const day = (d) => new Date(`${String(d).slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const STATUS = { sent: ["Sent", "bg-green-100 text-green-800"], failed: ["Not delivered", "bg-red-100 text-red-700"], cancelled: ["Cancelled", "bg-gray-100 text-gray-500"], pending: ["Waiting", "bg-amber-100 text-amber-800"] };
const HOW = { email: "emailed", sms: "texted", "email,sms": "emailed and texted", app: "shown here only" };
const SOURCE = { you: "", assistant: " · set by the assistant", deadline: " · automatic", requirement: " · follow-up" };

export default function Reminders() {
  const [user, setUser] = useState(null);
  useEffect(() => { setUser(getUser()); }, []);
  const { data, error, reload } = useApi("/api/reminders");
  const tenders = useApi(can(user, "tenders:read") || user?.role === "admin" ? "/api/tenders" : null, [user]);
  const [mode, setMode] = useState("date");
  const [f, setF] = useState({ title: "", on: "", time: "", note: "", tender: "", days_before: "3" });
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const open = (tenders.data || []).filter((t) => t.deadline && ["saved", "interested", "bidding"].includes(t.status)).sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)));

  async function add(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const body = mode === "date" ? { title: f.title, on: f.on, time: f.time || undefined, note: f.note || undefined }
        : { title: f.title || undefined, tender: f.tender, days_before: Number(f.days_before), time: f.time || undefined, note: f.note || undefined };
      await api("/api/reminders", { method: "POST", body });
      setF({ title: "", on: "", time: "", note: "", tender: "", days_before: "3" }); await reload();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const cancel = async (id) => { try { await api(`/api/reminders/${id}`, { method: "DELETE" }); await reload(); } catch (x) { setErr(x.message); } };

  return (
    <Shell title="Reminders" error={error}>
      {err && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{err}</div>}
      <p className="text-sm text-gray-600">Reminders appear here and are sent to your email{user?.remind_sms ? " and phone" : ""} (change this under <a className="underline" href="/pm/team">Team &amp; Security</a>). All times are Kampala time. You can also just ask the assistant: &ldquo;remind me 3 days before the Kyengera bid closes&rdquo;.</p>

      <Panel title="New reminder">
        <form onSubmit={add} className="space-y-3">
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-1.5"><input type="radio" checked={mode === "date"} onChange={() => setMode("date")} /> On a date</label>
            {(tenders.data || []).length > 0 && <label className="flex items-center gap-1.5"><input type="radio" checked={mode === "tender"} onChange={() => setMode("tender")} /> Before a tender closes</label>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
            {mode === "date" ? <>
              <div className="lg:col-span-2"><Field label="Remind me to" required value={f.title} onChange={set("title")} placeholder="e.g. Buy the bid security" maxLength={200} /></div>
              <Field label="Date" type="date" required value={f.on} onChange={set("on")} />
              <Field label="Time (optional, default 08:00)" type="time" value={f.time} onChange={set("time")} />
            </> : <>
              <div className="lg:col-span-2"><Select label="Tender" required value={f.tender} blank="Choose a tender" onChange={set("tender")} options={open.map((t) => ({ v: t.id, l: `${t.title} (closes ${day(t.deadline)})` }))} /></div>
              <Select label="Remind me" value={f.days_before} blank={null} onChange={set("days_before")} options={[["7", "7 days before"], ["3", "3 days before"], ["2", "2 days before"], ["1", "1 day before"], ["0", "On the day"]].map(([v, l]) => ({ v, l }))} />
              <Field label="Time (optional, default 08:00)" type="time" value={f.time} onChange={set("time")} />
            </>}
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-end">
            <Field label={mode === "tender" ? "Note (optional)" : "Extra detail (optional)"} value={f.note} onChange={set("note")} maxLength={500} />
            <Btn disabled={busy}>{busy ? "Saving..." : "Set reminder"}</Btn>
          </div>
        </form>
      </Panel>

      <Panel title={`Waiting (${data?.pending.length || 0})`}>
        {!data?.pending.length ? <p className="text-sm text-gray-500">Nothing waiting.</p> : (
          <ul className="divide-y">{data.pending.map((r) => (
            <li key={r.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div><div className="font-medium">{r.title}</div><div className="text-xs text-gray-500">{when(r.remind_at)}{SOURCE[r.source]}{r.note ? ` · ${r.note}` : ""}</div></div>
              <button onClick={() => cancel(r.id)} className="text-xs text-red-700 hover:underline">Cancel</button>
            </li>
          ))}</ul>
        )}
      </Panel>

      <Panel title="Bids that will remind you automatically">
        <p className="text-xs text-gray-500 mb-2">Every tender marked <b>interested</b> or <b>bidding</b> reminds the people on it 7, 3 and 1 days before it closes, and on the day (from 08:00). Mark it submitted, won or lost and the reminders stop.</p>
        {!data?.watching.length ? <p className="text-sm text-gray-500">No open bids with a deadline in the next 60 days.</p> : (
          <ul className="divide-y">{data.watching.map((t) => (
            <li key={t.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div><div className="font-medium">{t.title}</div><div className="text-xs text-gray-500">Closes {day(t.deadline)}</div></div>
              <div className="text-right text-xs"><div className={t.days_left <= 3 ? "font-semibold text-red-700" : "text-gray-700"}>{t.days_left === 0 ? "closes today" : `${t.days_left} day${t.days_left === 1 ? "" : "s"} left`}</div>
                {t.next && <div className="text-gray-500">next reminder {t.next.days === 0 ? "on the day" : `${t.next.days} day${t.next.days === 1 ? "" : "s"} before`} ({day(t.next.date)})</div>}</div>
            </li>
          ))}</ul>
        )}
      </Panel>

      {data?.past.length > 0 && (
        <Panel title="Recent">
          <ul className="divide-y">{data.past.map((r) => {
            const [label, cls] = STATUS[r.status] || [r.status, "bg-gray-100"];
            return (
              <li key={r.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div><div>{r.message || r.title}</div><div className="text-xs text-gray-500">{when(r.remind_at)}{SOURCE[r.source]}{r.status === "sent" && r.channels ? ` · ${HOW[r.channels] || r.channels}` : ""}{r.error ? ` · ${r.error}` : ""}</div></div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>
              </li>
            );
          })}</ul>
        </Panel>
      )}
    </Shell>
  );
}
