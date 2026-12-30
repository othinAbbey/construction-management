import { useEffect, useState } from "react";
import posthog from "posthog-js";
import { Shell, Btn, Del, Field, Form, Panel, Select, Table } from "../../components/pm/ui";
import { api, can, getUser, setUser, startSession, useApi, when } from "../../lib/pm";
import YourData from "../../components/pm/YourData";

/** Verify your email, add and verify a phone number, and choose what the subcontracts marketplace emails you about. */
function AccountVerification({ me, onChange }) {
  const [emailCode, setEmailCode] = useState("");
  const [phone, setPhone] = useState(me.phone || "");
  const [phoneCode, setPhoneCode] = useState("");
  const [err, setErr] = useState(""), [ok, setOk] = useState("");
  const [busy, setBusy] = useState("");
  const apply = (u) => { const merged = { ...getUser(), ...u }; setUser(merged); onChange(merged); };
  const run = (label, fn, msg) => { setErr(""); setOk(""); setBusy(label); fn().then((u) => { if (u?.id) apply(u); if (msg) setOk(msg); }).catch((e) => setErr(e.message)).finally(() => setBusy("")); };

  const alerts = (<>
    {err && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">{err}</div>}
    {ok && <div className="text-sm text-green-800 bg-green-50 border border-green-200 rounded p-2">{ok}</div>}
  </>);
  const refresh = () => api("/api/me");        // the phone endpoints answer with a status, not the user: read the user again

  return (
    <>
      {(err || ok) && <div className="space-y-2">{alerts}</div>}

      <Panel title="Verify your email">
        {me.email_verified ? (
          <div className="text-sm text-green-700">{me.email} is verified. ✓</div>
        ) : (
          <div className="space-y-2">
            <div className="text-sm text-gray-600">Enter the code we <b>emailed</b> to {me.email}.</div>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Email code" value={emailCode} onChange={setEmailCode} maxLength={6} inputMode="numeric" autoComplete="one-time-code" />
              <Btn disabled={!!busy || emailCode.length < 4} onClick={() => run("ev", () => api("/api/me/email/verify", { method: "POST", body: { code: emailCode } }), "Email verified.")}>{busy === "ev" ? "Checking..." : "Verify email"}</Btn>
              <Btn kind="secondary" disabled={!!busy} onClick={() => run("er", () => api("/api/me/email/resend", { method: "POST" }), "A new code was emailed.")}>{busy === "er" ? "Sending..." : "Resend email code"}</Btn>
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Verify your phone number">
        {me.phone && me.phone_verified ? (
          <div className="text-sm text-green-700">{me.phone} is verified. ✓</div>
        ) : me.phone ? (
          <div className="space-y-2">
            <div className="text-sm text-gray-600">Enter the code we <b>texted</b> to {me.phone}.</div>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Phone code" value={phoneCode} onChange={setPhoneCode} maxLength={6} inputMode="numeric" autoComplete="one-time-code" />
              <Btn disabled={!!busy || phoneCode.length < 4} onClick={() => run("pv", () => api("/api/me/phone/verify", { method: "POST", body: { code: phoneCode } }), "Phone number verified.")}>{busy === "pv" ? "Checking..." : "Verify phone"}</Btn>
              <Btn kind="secondary" disabled={!!busy} onClick={() => run("pr", () => api("/api/me/phone/resend", { method: "POST" }), "A new code was texted.")}>{busy === "pr" ? "Sending..." : "Resend text code"}</Btn>
            </div>
            <div className="text-xs text-gray-500">Wrong number? <button className="underline" onClick={() => { setPhoneCode(""); run("pw", async () => { const u = await refresh(); return { ...u, phone: null, phone_verified: false }; }); }}>Use a different one</button></div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-sm text-gray-600">Add your number and we&apos;ll text you a code.</div>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Phone number, with country code" value={phone} onChange={setPhone} placeholder="+256700000000" />
              <Btn disabled={!!busy || phone.trim().length < 8} onClick={() => run("ps", async () => { await api("/api/me/phone", { method: "POST", body: { phone } }); setPhoneCode(""); return refresh(); }, "A code was texted to that number. Enter it below.")}>{busy === "ps" ? "Sending..." : "Add & text code"}</Btn>
            </div>
          </div>
        )}
      </Panel>

      <Panel title="How should reminders reach me?">
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={me.remind_email} disabled={!!busy} onChange={(e) => run("rm", () => api("/api/me/notifications", { method: "PATCH", body: { remind_email: e.target.checked } }))} />
            Email me (needs a verified email)
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={me.remind_sms} disabled={!!busy || !(me.phone && me.phone_verified)} onChange={(e) => run("rm", () => api("/api/me/notifications", { method: "PATCH", body: { remind_sms: e.target.checked } }))} />
            Text me {me.phone && me.phone_verified ? `(${me.phone})` : "(verify your phone number above first)"}
          </label>
          <p className="text-xs text-gray-500">Bid-deadline reminders and ones you set under <a className="underline" href="/pm/reminders">Reminders</a>. They always appear there as well.</p>
        </div>
      </Panel>

      <Panel title="Email me about the subcontracts marketplace">
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={me.notify_subcontracts} disabled={!!busy}
              onChange={(e) => run("ns", () => api("/api/me/notifications", { method: "PATCH", body: { notify_subcontracts: e.target.checked, notify_subcontractors: me.notify_subcontractors } }))} />
            A new subcontract is posted (work another company is offering)
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={me.notify_subcontractors} disabled={!!busy}
              onChange={(e) => run("ns", () => api("/api/me/notifications", { method: "PATCH", body: { notify_subcontracts: me.notify_subcontracts, notify_subcontractors: e.target.checked } }))} />
            A new subcontractor is posted (a company now available to take on work)
          </label>
          <p className="text-xs text-gray-500">Only sent to a verified email, and never for your own company&apos;s listings.</p>
        </div>
      </Panel>
    </>
  );
}

export default function Team() {
  const [me, setMe] = useState(null);
  useEffect(() => { setMe(getUser()); api("/api/me").then((u) => { setUser(u); setMe(u); }).catch(() => {}); }, []);
  const admin = can(me, "users:manage");
  const users = useApi(admin ? "/api/users" : null, [admin]);
  const roles = useApi(admin ? "/api/roles" : null, [admin]);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [pw, setPw] = useState({ current: "", password: "", again: "" });
  const [code, setCode] = useState(null);
  const run = (fn, msg) => fn().then(() => { setErr(""); if (msg) setOk(msg); }).catch((e) => { setOk(""); setErr(e.message); });
  const roleOptions = (roles.data || []).map((r) => ({ v: r.code, l: r.name }));

  const changePassword = (e) => {
    e.preventDefault();
    if (pw.password !== pw.again) return setErr("The two new passwords do not match.");
    run(async () => { startSession(await api("/api/me/password", { method: "POST", body: { current: pw.current, password: pw.password } })); setPw({ current: "", password: "", again: "" }); },
      "Password changed. Other devices have been signed out.");
  };

  return (
    <Shell title="Team & Security" error={err || users.error || roles.error}>
      {ok && <div className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg p-3">{ok}</div>}
      <Panel title="Change my password">
        <form onSubmit={changePassword} className="grid gap-3 sm:grid-cols-4 items-end">
          <Field label="Current password" type="password" required value={pw.current} onChange={(v) => setPw({ ...pw, current: v })} autoComplete="current-password" />
          <Field label="New password (8+)" type="password" required minLength={8} value={pw.password} onChange={(v) => setPw({ ...pw, password: v })} autoComplete="new-password" />
          <Field label="Repeat new password" type="password" required minLength={8} value={pw.again} onChange={(v) => setPw({ ...pw, again: v })} autoComplete="new-password" />
          <Btn>Change password</Btn>
        </form>
      </Panel>

      {me && <AccountVerification me={me} onChange={setMe} />}
      {me && <YourData me={me} />}

      {admin && (
        <>
          {code && (
            <div className="bg-yellow-50 border border-yellow-300 rounded-xl p-4 text-sm">
              <div>One-time reset code for <b>{code.email}</b>:</div>
              <div className="font-mono text-2xl tracking-widest my-2">{code.code}</div>
              <div className="text-gray-600">Give it to them privately. It works once and expires {when(code.expires)}. They enter it at <b>Sign in &rarr; Forgot your password?</b></div>
              <button className="mt-2 text-xs underline" onClick={() => setCode(null)}>Hide</button>
            </div>
          )}
          <Panel title="Create an account">
            <Form cta="Create account" onSubmit={(v) => run(async () => { await api("/api/users", { method: "POST", body: v }); posthog.capture("team_member_created", { role: v.role }); await users.reload(); await roles.reload(); }, `Account created for ${v.email}. Give them the password you chose; they can change it after signing in.`)} fields={[
              { k: "name", label: "Name" }, { k: "email", label: "Email", type: "email", req: true },
              { k: "password", label: "Temporary password (8+)", type: "password", req: true, generate: true },
              { k: "role", label: "Role", def: "user", req: true, options: roleOptions },
            ]} />
            <div className="mt-3 grid gap-1 text-xs text-gray-500 sm:grid-cols-2">
              {(roles.data || []).map((r) => <div key={r.code}><b className="text-gray-700">{r.name}:</b> {r.description || "Custom role"}</div>)}
            </div>
            <p className="mt-2 text-xs text-gray-500">Need a different mix of access? Create a role on the <a className="underline" href="/pm/roles">Roles &amp; Access</a> page.</p>
          </Panel>
          <Table head={["Name", "Email", "Role", "Status", "Added", ""]}>
            {(users.data || []).map((u) => (
              <tr key={u.id} className="border-t">
                <td className="p-2.5">{u.name}</td><td className="p-2.5">{u.email}</td>
                <td className="p-2.5"><Select label="" value={u.role || ""} blank={null} onChange={(role) => run(async () => { await api(`/api/users/${u.id}`, { method: "PATCH", body: { role } }); await users.reload(); await roles.reload(); })} options={roleOptions} /></td>
                <td className="p-2.5"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.status === "active" ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"}`}>{u.status}</span></td>
                <td className="p-2.5 whitespace-nowrap">{when(u.created)}</td>
                <td className="p-2.5 whitespace-nowrap space-x-3">
                  <button className="text-xs text-blue-700 hover:underline" onClick={() => run(async () => setCode(await api(`/api/users/${u.id}/reset`, { method: "POST" })))}>Reset password</button>
                  {u.id !== me?.id && <button className="text-xs text-blue-700 hover:underline" onClick={() => run(async () => { await api(`/api/users/${u.id}`, { method: "PATCH", body: { status: u.status === "active" ? "disabled" : "active" } }); await users.reload(); })}>{u.status === "active" ? "Disable" : "Enable"}</button>}
                  {u.id !== me?.id && <Del onClick={() => run(async () => { await api(`/api/users/${u.id}`, { method: "DELETE" }); await users.reload(); await roles.reload(); })} />}
                </td>
              </tr>
            ))}
          </Table>
        </>
      )}
    </Shell>
  );
}
