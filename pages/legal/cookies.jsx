import Link from "next/link";
import { H, LegalPage, P, Table, UL, useController } from "../../components/LegalPage";
import { useLegal } from "../../lib/legal";
import { TOOLS } from "../../lib/analytics";

/**
 * KEEP THIS TABLE IN STEP WITH THE CODE. It lists every item the website puts in your browser. If you add storage (a new
 * localStorage key, a cookie, a cache), add it here too. Anything that is not strictly needed to run the service (analytics,
 * advertising, tracking) needs the person's consent first: see lib/consent.js.
 */
const STORAGE = [
  ["cm_token", "Browser storage", "Keeps you signed in", "Until you sign out, or about 12 hours"],
  ["cm_user", "Browser storage", "Remembers who you are and your company's name and logo so pages open quickly", "Until you sign out"],
  ["bs_assistant_chat", "Session storage", "Keeps your conversation with the assistant while the tab is open", "Until you close the tab or start a new chat"],
  ["site_project, site_projects", "Browser storage", "Site Updates phone app: remembers the last project and the project list so it works without signal", "Until you clear your browser data"],
  ["buildsuite360-site", "Phone database (IndexedDB)", "Site Updates phone app: holds logs, issues, expenses and photos waiting to be sent when you have signal", "Until they are sent or you remove them"],
  ["site-v1", "Offline files (service worker cache)", "Lets the Site Updates phone app open with no signal", "Until a newer version replaces it"],
  ["bs_cookie_notice_v1", "Browser storage", "Remembers that you have seen the cookie notice", "Until you clear your browser data"],
  ["bs_consent_v1", "Browser storage", "Remembers your choices about the optional tools below (yes or no for each)", "Until you clear your browser data"],
  ["bs_flash", "Session storage", "Shows you a one-time message after you sign in, then is removed", "Seconds"],
];

export default function Cookies() {
  const { privacy_version } = useLegal();
  const { c, email } = useController();
  return (
    <LegalPage title="Cookie Policy" version={privacy_version}
      intro={TOOLS.length
        ? <>{c.product} keeps a few things in your browser so that it works. It also uses the optional tools listed below, but <b>only if you agree</b>. This page lists all of it.</>
        : <>{c.product} does not use advertising or tracking cookies. It keeps a few things in your browser only so that it works. This page lists all of them.</>}>

      <H id="what">What is stored, and why</H>
      <P>Websites can save small pieces of information on your device, using cookies and similar tools such as browser storage. We <b>do not set any cookies</b>. We use browser storage for the items below, and all of them are strictly necessary for the service you asked for: signing in, remembering your choices, and letting the phone app work offline.</P>
      <Table head={["Name", "Kind", "What it is for", "How long"]} rows={STORAGE} />

      {TOOLS.length > 0 && (<>
        <H id="optional">Optional tools (only if you agree)</H>
        <P>These run <b>only if you choose to allow them</b> in the cookie notice. Until you do, none of them is loaded and nothing is sent to them. You can change your mind at any time from <b>Cookie settings</b> in the footer; turning one off stops it straight away. They are told the shape of the page you are on (for example /pm/projects/:id, never a real id, search or company detail) and, for sign-up and the contact form, one fixed event. They are never given tender, company, project or personal details.</P>
        <Table head={["Tool", "Who runs it", "What it does", "Needs your OK for"]} rows={TOOLS.map((t) => [t.name, t.company, t.what, "Visit statistics"])} />
      </>)}

      <H id="ours">Our own counts and crash reports</H>
      <P>Separately, our own server counts how often each feature is used (for example &ldquo;a tender was added&rdquo;), per company and per day, and keeps a list of crashes so we can fix them. These counts hold no names or contents, and crash reports are cleaned of emails, tokens, numbers and web-address details before they are saved. They stay on our server, go to no one else, and put nothing on your device, so they do not need your consent. They are described in our Privacy Policy.</P>

      <H id="not">What we do not do</H>
      <UL>
        {TOOLS.length ? <li>We do not run any analytics tool unless you allow it, and we never give one your tender, company, project or personal details.</li> : <li>We do not use analytics, advertising or social-media tracking cookies or scripts.</li>}
        {TOOLS.length ? <li>We do not use what you do inside the signed-in workspace for advertising.</li> : <li>We do not load third-party trackers, and we do not share what you do on the site with advertisers.</li>}
        <li>We do not build a profile of you for advertising.</li>
      </UL>
      <P>The storage in the first table is strictly necessary, so we do not ask for consent for it. Anything that is not strictly necessary is switched off until you choose to allow it, and you can change your mind at any time.</P>

      <H id="control">Your control</H>
      <P>You can clear or block this storage in your browser settings. If you do, you will be signed out and the phone app will forget its saved project list, and anything waiting to be sent from the phone app may be lost, so send it first. Blocking essential storage may stop the service from working.</P>

      <H id="more">More</H>
      <P>How we use personal data is in our <Link href="/legal/privacy" className="underline">Privacy Policy</Link>. Questions: {email}.</P>
    </LegalPage>
  );
}
