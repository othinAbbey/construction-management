/**
 * Cookie and storage consent. Without consent, Buildsuite360 stores NOTHING in the browser except what it needs to work (see the Cookie
 * Policy): the sign-in, your choices, and the phone app's offline queue. The only optional script is PostHog analytics (lib/posthog.js).
 * Any analytics or marketing script MUST be loaded only after `hasConsent("analytics")` (or "marketing") is true, which is
 * false until the person opts in:
 *
 *     if (hasConsent("analytics")) loadAnalytics();
 *
 * and a settings panel must call `setConsent`. Do not add a tracking script without doing both.
 */
const KEY = "bs_consent_v1";
export const OPTIONAL_CATEGORIES = ["analytics", "marketing"];

const read = () => { try { return JSON.parse(window.localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
export const hasConsent = (category) => typeof window !== "undefined" && read()[category] === true;      // nothing optional is on until the person says so
export function setConsent(category, allowed) {
  if (!OPTIONAL_CATEGORIES.includes(category)) return;
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...read(), [category]: !!allowed, updated: new Date().toISOString() })); } catch { /* storage blocked: stays off */ }
}
