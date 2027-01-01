import Link from "next/link";
import { Fill, H, LegalPage, P, Table, UL, useController } from "../../components/LegalPage";
import { useLegal } from "../../lib/legal";
import { TOOLS } from "../../lib/analytics";

const SECTIONS = [["who", "Who we are"], ["collect", "What we collect"], ["why", "Why we use it"], ["ai", "AI features"], ["share", "Who we share it with"], ["abroad", "Sending data abroad"],
  ["keep", "How long we keep it"], ["rights", "Your rights"], ["security", "Keeping it safe"], ["children", "Age limit"], ["changes", "Changes"], ["contact", "Contact and complaints"]];

export default function Privacy() {
  const { privacy_version, retention: r, min_age } = useLegal();
  const { c, name, email, address } = useController();
  const days = (n) => (n > 0 ? `${n} days` : "until it is deleted");
  return (
    <LegalPage title="Privacy Policy" version={privacy_version} sections={SECTIONS}
      intro={<>This explains what personal data {c.product} collects, why, who sees it, how long we keep it, and what control you have. We have tried to write it in plain words.</>}>

      <H id="who">1. Who we are</H>
      <P>{c.product} is run by {name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;), {address}, {c.country}. We decide why and how your personal data is used, so we are the &ldquo;data controller&rdquo; under Uganda&apos;s Data Protection and Privacy Act, 2019 and, where it applies to you, similar laws elsewhere. Our registration with Uganda&apos;s Personal Data Protection Office: <Fill value={c.pdpo_registration} what="registration number" />.</P>
      <P>Questions about your data: <b>{email}</b>.</P>

      <H id="collect">2. What we collect</H>
      <P><b>What you give us</b></P>
      <UL>
        <li><b>Your account:</b> your name, work email, password (we keep only a scrambled, one-way version of it, never the password itself), and optionally a phone number.</li>
        <li><b>Your company:</b> its name, logo, address and contact details, and who is in your team and what each person may do.</li>
        <li><b>What you add to your workspace:</b> projects, tasks, budgets and costs, site logs, issues, photos and documents you upload (including receipts and drafts of bids), tender records and notes, chat messages, and subcontract listings and replies.</li>
        <li><b>Messages to us:</b> if you use the Contact form: your name, email, optional phone number and your message.</li>
        <li><b>Your choices:</b> which emails and texts you want, and when you accepted our Terms and this policy.</li>
      </UL>
      <P><b>What we record automatically</b></P>
      <UL>
        <li><b>An activity record</b> of who did what and when in a workspace (for example &ldquo;added a cost&rdquo;, &ldquo;signed in&rdquo;). It helps companies see what happened and helps us keep the service secure.</li>
        <li><b>Technical records</b> kept by our hosting provider, such as your network (IP) address and the pages or requests made, for security and to keep the service running.</li>
        <li><b>Feature-use counts:</b> our server counts how often each feature is used (for example &ldquo;a tender was added&rdquo;), per company and per day. The counts hold no names and no contents.</li>
        <li><b>Crash reports:</b> when a page or the server fails, the error text is saved so we can fix it. It is cleaned of emails, tokens, numbers and web-address details first, and it does not say who it happened to.</li>
        <li><b>Information stored in your browser or phone</b> to make the service work. See our <Link href="/legal/cookies" className="underline">Cookie Policy</Link>. {TOOLS.length ? "Optional visit-statistics tools run only if you agree to them (see section 5)." : "We do not use advertising or tracking cookies."}</li>
      </UL>
      <P><b>From public sources:</b> tender notices published by organisations such as the World Bank, the African Development Bank, UNDP and Uganda&apos;s government procurement portal. These are about organisations and projects, though a notice can name a contact person.</P>

      <H id="why">3. Why we use it</H>
      <Table head={["What we do", "Why we are allowed to"]} rows={[
        ["Create and run your account and workspace, and give you the features you use", "To carry out our agreement with you (the Terms of Service)"],
        ["Keep the service secure, prevent abuse and fraud, fix problems, keep the activity record", "Our legitimate interest in running a safe service"],
        ["Send codes to verify your email and phone, and service messages such as security and billing notices", "To carry out our agreement with you"],
        ["Send reminders you set, deadline reminders for bids you are working on", "To carry out our agreement with you, and your settings"],
        ["Email you about new subcontracts or subcontractors, and text you reminders", "Your consent. These are off until you switch them on, and you can switch them off at any time"],
        ["Count how features are used, and record crashes, to improve the service and fix faults", "Our legitimate interest in running and improving the service (the counts hold no names or contents)"],
        ...(TOOLS.length ? [["Measure visits to our public pages and whether our adverts lead to sign-ups, using the tools in section 5", "Your consent. They are off until you allow them in the cookie notice, and you can withdraw it at any time"]] : []),
        ["Answer a message you send us", "Our legitimate interest in replying to you, and your request"],
        ["Meet legal duties, and respond to lawful requests from authorities", "Our legal obligations"],
      ]} />
      <P>We do not sell your personal data, and we do not use what you do inside the service to target advertising.</P>

      <H id="ai">4. AI features</H>
      <P>Some features use artificial intelligence: reading tender documents, reading a photo of a receipt or a notice, checking a draft bid against its requirements, drafting site logs from chat messages, and the project assistant. When you use one, the content it needs (for example a document, a photo or a message) is sent to our AI provider, Anthropic, to produce the result. It is sent when you use the feature. Two features also run by themselves: a tender&apos;s documents are read when you mark the tender as one you are interested in, and the site chat helper reads messages posted in a project chat room.</P>
      <UL>
        <li>The AI suggests; a person confirms. It does not make decisions with legal effect about you on its own, and it does not change your records until someone confirms.</li>
        <li>AI can be wrong. Please check what it produces before relying on it.</li>
        <li>Please do not put into AI features personal data that does not belong in a construction workspace.</li>
      </UL>

      <H id="share">5. Who we share it with</H>
      <P><b>Inside your company:</b> people in your workspace see what their role allows. <b>Other companies:</b> subcontract listings and availability notices you post are visible to other signed-in companies, and replies are visible only to the two companies involved. Please do not put personal data in a listing that you do not want others to see.</P>
      <P><b>Service providers</b> who process data for us, only to provide the service:</P>
      <Table head={["Provider", "What it does for us", "Where"]} rows={[
        ["Render", "Hosting and our database", "United States"],
        ["Anthropic", "AI features (section 4)", "United States"],
        ["Resend", "Sending email (verification, reminders, notices)", "United States"],
        ["Africa's Talking", "Sending text messages (verification codes, reminders you chose)", "Kenya / Uganda region"],
        ["Microsoft Azure", "Turning advert text into speech, for our own marketing videos", "South Africa"],
        ...TOOLS.map((t) => [t.company + " (" + t.name + ")", t.what + "; only if you agree", "Outside Uganda (see their own policy)"]),
      ]} />
      {TOOLS.length > 0 && <P><b>Optional tools, only if you agree</b> (see the Cookie Policy): {TOOLS.map((t) => t.name).join(", ")}. They are given only the shape of the page you are on and fixed sign-up and contact events, never your account, tender, company or project details. If you do not agree, none of them runs.</P>}
      <P>We may also disclose data if the law requires it, or to protect people&apos;s safety or our legal rights. If we ever sell or merge the business, your data may move to the new owner, who must respect this policy.</P>

      <H id="abroad">6. Sending data abroad</H>
      <P>Our providers are mostly outside Uganda, so your data is sent to and stored in other countries. We choose providers that commit to protecting personal data, and we only send what is needed for the service. Where the law requires a basis for sending data abroad, we rely on contracts with the provider and, where needed, your consent.</P>

      <H id="keep">7. How long we keep it</H>
      <Table head={["Data", "How long"]} rows={[
        ["Your account and everything in your workspace", `Until you or your company deletes it. Deleting an account has a ${r.deletion_grace_days}-day grace period; then it is removed.`],
        ["Activity record (who did what)", days(r.audit_days)],
        ["Contact-form messages", days(r.contact_days)],
        ["Reminders that have already been sent", days(r.reminders_days)],
        ["Assistant requests you confirmed or cancelled", days(r.assistant_actions_days)],
        ["Usage counters (plan limits)", days(r.usage_days)],
        ["Feature-use counts", days(r.analytics_days)],
        ["Crash reports", "90 days after the crash was last seen"],
        ["Email and phone verification codes", "Removed once used or expired"],
      ]} />
      <P>When an account is deleted, the person&apos;s name is removed from the activity record and what they added to the company workspace stays with the company without their name. If the only person in a company deletes their account, the whole company workspace is deleted. Deleted data can stay in our hosting provider&apos;s routine backups for a short time until they are overwritten.</P>

      <H id="rights">8. Your rights</H>
      <P>You can ask us to:</P>
      <UL>
        <li><b>Give you a copy</b> of your personal data. Use <b>Team &amp; Security → Your data → Download my data</b>: you get it as a file straight away.</li>
        <li><b>Correct</b> what is wrong. You can change your name and phone yourself; for anything else, contact us.</li>
        <li><b>Delete</b> your account and data. Use <b>Team &amp; Security → Your data → Delete my account</b>.</li>
        <li><b>Stop or limit</b> some uses, or <b>object</b> to them, and <b>withdraw consent</b> at any time (for example switch off marketplace emails or texts in Team &amp; Security). Withdrawing does not affect what we did before.</li>
        <li><b>Take your data with you</b> in a common format (the download is a JSON file).</li>
      </UL>
      <P>We aim to answer within 30 days. Data in a company workspace (projects, tenders and so on) belongs to the company; ask your company&apos;s administrator, or us, and we will help. You can also complain to the data protection authority: in Uganda, the Personal Data Protection Office.</P>

      <H id="security">9. Keeping it safe</H>
      <P>We use encrypted connections, store passwords only in scrambled form, limit what each person can see by role and by company, keep an activity record, limit repeated sign-in and message attempts, and hash verification codes. No system is completely secure. If a breach puts your personal data at risk, we will tell the Personal Data Protection Office and the people affected as the law requires.</P>

      <H id="children">10. Age limit</H>
      <P>{c.product} is for businesses and is only for people who are {min_age} or older. We do not knowingly collect data from anyone under {min_age}. If you think we have, contact us and we will delete it.</P>

      <H id="changes">11. Changes</H>
      <P>When we change this policy we will update the version and date above. For important changes we will ask you to read and accept it again before you carry on.</P>

      <H id="contact">12. Contact and complaints</H>
      <P>{name}, {address}, {c.country}. Email: {email}. Please tell us first so that we can try to put things right.</P>
    </LegalPage>
  );
}
