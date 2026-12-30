/**
 * Cookie and storage consent. Buildsuite360 always stores what it needs to work (the sign-in, your choices, the phone app's offline queue).
 * Everything else is OPTIONAL and OFF until the person opts in, here:
 *   "analytics"  website-visit statistics (lib/analytics.js: Google Analytics, PostHog)
 * A tool is loaded only if `hasConsent(category)` is true, and withdrawing consent stops it (the page reloads). Never add a tracking
 * script without going through lib/analytics.js, and list it on the Cookie Policy page (it builds that list from the same place).
 */
const KEY = "bs_consent_v1";
export const OPTIONAL_CATEGORIES = ["analytics"];

const read = () => { try { return JSON.parse(window.localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
export const hasConsent = (category) => typeof window !== "undefined" && read()[category] === true;      // nothing optional is on until the person says so
/** True once the person has made a choice (either way), so the notice does not nag. */
export const hasDecided = () => typeof window !== "undefined" && !!read().updated;
export function setConsent(category, allowed) {
  if (!OPTIONAL_CATEGORIES.includes(category)) return;
  const was = hasConsent(category);
  try { window.localStorage.setItem(KEY, JSON.stringify({ ...read(), [category]: !!allowed, updated: new Date().toISOString() })); } catch { /* storage blocked: stays off */ }
  window.dispatchEvent(new CustomEvent("bs:consent", { detail: { category, allowed: !!allowed, was } }));
}
