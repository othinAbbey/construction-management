import { hasConsent } from "./consent";

/**
 * Outside analytics tools. Each is OFF unless (1) its setting is present at build time and (2) the visitor agreed to its category
 * (lib/consent.js). They are told only the page's SHAPE (/pm/projects/:id, never a real id or a query string) and a few fixed event
 * names. They are never given tender, company, project or personal details.
 *
 * Settings (Netlify, then redeploy): NEXT_PUBLIC_GA_ID (G-XXXX),
 * NEXT_PUBLIC_POSTHOG_KEY (phc_...) with NEXT_PUBLIC_POSTHOG_HOST (https://eu.i.posthog.com, https://us.i.posthog.com, or your own server),
 * The values are checked here, so a typo cannot inject anything.
 */
const ok = (v, re) => (v && re.test(v) ? v : "");
const GA = ok(process.env.NEXT_PUBLIC_GA_ID, /^G-[A-Z0-9]{4,14}$/);
const POSTHOG = ok(process.env.NEXT_PUBLIC_POSTHOG_KEY, /^phc_[A-Za-z0-9]{20,80}$/);
const POSTHOG_HOST = ok(process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com", /^https:\/\/[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{2,5})?$/i);

/** What the Cookie Policy page and the notice list. */
export const TOOLS = [
  { id: "ga", on: !!GA, category: "analytics", name: "Google Analytics", company: "Google", what: "counts visits and which pages are used, with no advertising features and no personal details" },
  { id: "posthog", on: !!POSTHOG && !!POSTHOG_HOST, category: "analytics", name: "PostHog", company: "PostHog", what: "counts visits and which pages and sign-up steps are used; no screen recordings and no automatic click capture" },
].filter((t) => t.on);
export const toolsIn = (category) => TOOLS.filter((t) => t.category === category);

/** A page address reduced to its shape: no query or fragment, long ids replaced by :id. */
export function safePath(p) {
  const path = String(p || "/").split(/[?#]/)[0] || "/";
  return path.split("/").map((s) => (/^[0-9a-f-]{16,}$/i.test(s) || /^[A-Za-z0-9_-]{20,}$/.test(s) || /^\d{4,}$/.test(s) ? ":id" : s)).join("/").slice(0, 120);
}

const loaded = new Set();
const add = (src, attrs = {}) => { const s = document.createElement("script"); s.async = true; s.src = src; for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v); document.head.appendChild(s); };

function loadGA() {
  if (!GA || loaded.has("ga")) return; loaded.add("ga");
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };      // eslint-disable-line prefer-rest-params
  window.gtag("js", new Date());
  window.gtag("config", GA, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, anonymize_ip: true });
  add(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA)}`);
}
/**
 * PostHog, with its risky features forced off: no screen recording (it would film tenders and company data), no automatic click or text
 * capture, no surveys, no feature flags, no person profiles. It only gets the page shapes and fixed events we send, and `sanitize_properties`
 * strips query strings and ids from every address it would attach, including the referrer.
 */
function loadPostHog() {
  if (!POSTHOG || !POSTHOG_HOST || loaded.has("posthog")) return; loaded.add("posthog");
  /* PostHog's own loader stub: queues calls until its script has arrived. */
  (function (t, e) { let o, n, p, r; if (e.__SV) return; window.posthog = e; e._i = []; e.init = function (i, s, a) {
    function g(tt, ee) { const oo = ee.split("."); if (oo.length === 2) { tt = tt[oo[0]]; ee = oo[1]; } tt[ee] = function () { tt.push([ee].concat(Array.prototype.slice.call(arguments, 0))); }; }      // eslint-disable-line prefer-rest-params
    p = t.createElement("script"); p.type = "text/javascript"; p.crossOrigin = "anonymous"; p.async = true;
    p.src = s.api_host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js"; r = t.getElementsByTagName("script")[0]; r.parentNode.insertBefore(p, r);
    let u = e; if (a !== undefined) u = e[a] = []; else a = "posthog"; u.people = u.people || [];
    o = "init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags on onFeatureFlags onSessionId identify setPersonProperties group reset get_distinct_id alias set_config startSessionRecording stopSessionRecording captureException opt_in_capturing opt_out_capturing debug".split(" ");
    for (n = 0; n < o.length; n++) g(u, o[n]); e._i.push([i, s, a]); }; e.__SV = 1; })(document, window.posthog || []);
  const shape = (u) => { try { const x = new URL(u, window.location.origin); return x.origin + safePath(x.pathname); } catch { return ""; } };
  window.posthog.init(POSTHOG, {
    api_host: POSTHOG_HOST, autocapture: false, capture_pageview: false, capture_pageleave: false, disable_session_recording: true, disable_surveys: true,
    advanced_disable_feature_flags: true, person_profiles: "identified_only", respect_dnt: true, mask_all_text: true, mask_all_element_attributes: true,
    sanitize_properties: (props) => { const p = { ...props }; if (p.$current_url) p.$current_url = shape(p.$current_url); if (p.$pathname) p.$pathname = safePath(p.$pathname); if (p.$referrer && p.$referrer !== "$direct") p.$referrer = shape(p.$referrer) || "$direct"; return p; },
  });
}
/** Load whatever the visitor has agreed to (and nothing else). Safe to call as often as you like. */
export function applyConsent(path) {
  if (typeof window === "undefined") return;
  if (hasConsent("analytics")) { loadGA(); loadPostHog(); }
}

/** Tell the loaded tools about a page view (shape only). */
export function trackPage(path) {
  if (typeof window === "undefined") return;
  const shape = safePath(path), url = `${window.location.origin}${shape}`;
  if (loaded.has("ga") && window.gtag) window.gtag("event", "page_view", { page_location: url, page_path: shape, page_title: shape });
  if (loaded.has("posthog") && window.posthog) window.posthog.capture("$pageview", { $current_url: url, $pathname: shape });
}

const EVENTS = new Set(["sign_up", "contact_submit"]);
/** A fixed event (sign_up, contact_submit), with no details. Resolves shortly after, so a page that is about to change still gets it out. */
export async function trackEvent(name) {
  if (!EVENTS.has(name) || typeof window === "undefined") return;
  if (loaded.has("ga") && window.gtag) window.gtag("event", name);
  if (loaded.has("posthog") && window.posthog) window.posthog.capture(name);
  if (loaded.size) await new Promise((r) => setTimeout(r, 350));
}

/**
 * Wires the tools to the page: loads what is allowed now, follows consent changes (turning something off reloads the page, which is the only
 * way to stop a script that is already running). Returns a function that undoes it.
 */
export function startAnalytics(router) {
  const path = () => window.location.pathname;
  const first = () => { applyConsent(path()); trackPage(path()); };
  const onChange = (e) => { if (e.detail?.was && !e.detail.allowed) window.location.reload(); else { applyConsent(path()); trackPage(path()); } };
  const onRoute = (url) => {
    const p = String(url).split(/[?#]/)[0];
    applyConsent(p); trackPage(p);
  };
  first();
  window.addEventListener("bs:consent", onChange);
  router.events.on("routeChangeComplete", onRoute);
  return () => { window.removeEventListener("bs:consent", onChange); router.events.off("routeChangeComplete", onRoute); };
}
