import posthog from "posthog-js";
import { hasConsent } from "./consent";

// Browser only. PostHog starts only after the person has allowed analytics (see lib/consent.js). Until then, calls such as
// posthog.capture() send nothing.
// Pass the signed-in user (or null) so that someone who is already signed in is identified as soon as PostHog starts.
export function initPostHog(user) {
  if (typeof window === "undefined") return;

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const name = token ? "NEXT_PUBLIC_POSTHOG_HOST" : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
      console.error(`${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`);
    }
    return;
  }

  if (!hasConsent("analytics")) return;

  if (!posthog.__loaded) {
    posthog.init(token, {
      api_host: "/ph-bs360", // same-origin proxy, see the rewrites in next.config.js
      ui_host: host.replace(".i.posthog.com", ".posthog.com"),
      defaults: "2026-08-30",
      capture_exceptions: true,
      // PostHog Logs: names the records sent with posthog.logger
      logs: { serviceName: "buildsuite360-web", environment: process.env.NODE_ENV },
      debug: process.env.NODE_ENV === "development",
    });
  }
  // Allowing again after having switched analytics off.
  if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing();

  if (user) identifyUser(user);
  else resetUser(); // signed out while PostHog was not running
}

/** Ties events and errors to the signed-in user. Safe to call again for the same user. */
export function identifyUser(user) {
  if (!posthog.__loaded || posthog.has_opted_out_capturing() || !user?.id) return;
  const id = String(user.id);
  const previous = posthog.get_property("$user_id");
  if (previous && previous !== id) posthog.reset(); // switched accounts without signing out
  posthog.identify(id, {
    email: user.email,
    name: user.name,
    role: user.role,
    organization_id: user.organization?.id,
    organization_name: user.organization?.name,
  });
}

/** Forgets the signed-in user. Does nothing for an anonymous visitor, so their history is kept. */
export function resetUser() {
  if (!posthog.__loaded || !posthog.get_property("$user_id")) return;
  posthog.reset();
  // reset() also clears the PostHog opt-out, so put it back for someone who has declined analytics.
  if (!hasConsent("analytics")) posthog.opt_out_capturing();
}
