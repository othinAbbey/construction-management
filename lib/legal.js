import { useEffect, useState } from "react";
import { API } from "./pm";

/**
 * Who runs the service and the current versions of the legal texts. They come from the server settings (LEGAL_NAME, LEGAL_EMAIL,
 * TERMS_VERSION ...), so the legal pages and the sign-up box can never disagree with what the server enforces.
 * Anything not filled in on the server stays blank here and the legal pages show it as "to be completed", never as an invented value.
 */
export const LEGAL_FALLBACK = {
  terms_version: "2026-12-10", privacy_version: "2026-12-10", min_age: 18,
  controller: { product: "Buildsuite360", name: "", address: "", email: "", phone: "", country: "Uganda", pdpo_registration: "" },
  retention: { audit_days: 1095, contact_days: 365, reminders_days: 180, assistant_actions_days: 90, site_updates_days: 90, usage_days: 730, deletion_grace_days: 14 },
};
let cache = null;
export function useLegal() {
  const [data, setData] = useState(cache || LEGAL_FALLBACK);
  useEffect(() => {
    if (cache) return;
    fetch(`${API}/api/legal`).then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => { cache = j; setData(j); }).catch(() => {});
  }, []);
  return data;
}
export const longDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
