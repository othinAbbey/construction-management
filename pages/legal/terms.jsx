import Link from "next/link";
import { H, LegalPage, P, UL, useController } from "../../components/LegalPage";
import { useLegal } from "../../lib/legal";

const SECTIONS = [["who", "Who we are and what this is"], ["eligibility", "Who can use it"], ["accounts", "Your account"], ["service", "The service"], ["tenders", "Tender information"],
  ["ai", "AI features"], ["marketplace", "The subcontracts marketplace"], ["content", "Your content"], ["use", "Acceptable use"], ["plans", "Plans and payment"], ["changes", "Changes, suspension and ending"],
  ["liability", "Our responsibility"], ["law", "Governing law"], ["contact", "Contact"]];

export default function Terms() {
  const { terms_version, min_age, retention } = useLegal();
  const { c, name, email, address } = useController();
  return (
    <LegalPage title="Terms of Service" version={terms_version} sections={SECTIONS}
      intro={<>These are the rules for using {c.product}. By creating an account or using the service, you agree to them. If you do not agree, please do not use it.</>}>

      <H id="who">1. Who we are and what this is</H>
      <P>{c.product} (&ldquo;the service&rdquo;) is run by {name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;), {address}, {c.country}. It is software for construction companies: project management, site records, tender search and bid tracking, material prices, BOQ extraction, a subcontracts marketplace, and AI helpers. These Terms, our <Link href="/legal/privacy" className="underline">Privacy Policy</Link>, our <Link href="/legal/cookies" className="underline">Cookie Policy</Link> and the <Link href="/pricing" className="underline">plans and subscription terms</Link> are the whole agreement between you and us.</P>

      <H id="eligibility">2. Who can use it</H>
      <UL>
        <li>You must be <b>{min_age} or older</b>. You confirm this when you sign up.</li>
        <li>The service is for <b>business use</b>. If you sign up for a company, you confirm that you have the authority to accept these Terms for it, and the company is bound by them.</li>
      </UL>

      <H id="accounts">3. Your account</H>
      <UL>
        <li>Each sign-up creates a separate, private workspace for your company, and you become its administrator. Administrators decide who else joins and what they can do.</li>
        <li>Give true information and keep it up to date. Keep your password secret and do not share one account between people. You are responsible for what happens under your account, so tell us at once if you think it has been misused.</li>
        <li>You can delete your account at any time (see section 11).</li>
      </UL>

      <H id="service">4. The service</H>
      <P>We work to keep the service available and accurate, but it is provided &ldquo;as is&rdquo;. It may be unavailable at times for maintenance or because of things outside our control, and features change over time. Calculations, quantities, rates, forecasts and reports are tools to help you: check them before you rely on them for a bid, a purchase or a site decision. The service is not engineering, legal, financial or tax advice.</P>

      <H id="tenders">5. Tender information</H>
      <P>Tender notices are collected from public sources and from what you or others enter. We do not run those tenders and are not connected to the organisations that publish them. Notices can be late, incomplete, changed or withdrawn. <b>Always check the original notice and its documents before you decide or bid.</b> We are not responsible for a tender you miss or a bid you lose or lose money on.</P>

      <H id="ai">6. AI features</H>
      <UL>
        <li>AI features (reading documents, receipts and notices, checking a draft bid, drafting records, the assistant) can make mistakes, miss things, or misread a document. They are a second pair of eyes, not a guarantee.</li>
        <li>A person must check AI output before relying on it or acting on it. We design the service so that the AI suggests and you confirm, but you remain responsible for what you save, submit or send.</li>
        <li>To provide these features, content is sent to our AI provider as set out in the Privacy Policy.</li>
      </UL>

      <H id="marketplace">7. The subcontracts marketplace</H>
      <P>The marketplace lets companies advertise subcontract work and availability and contact each other. We only provide the place to meet. We are not a party to any agreement between companies, we do not check or guarantee any company, listing or reply, and we are not responsible for what companies do or fail to do. Check who you are dealing with and put agreements in writing. Listings you post must be accurate, lawful and yours to post, and are visible to other signed-in companies.</P>

      <H id="content">8. Your content</H>
      <UL>
        <li>What you put into the service (projects, files, photos, records, messages, listings) stays <b>yours</b>. You are responsible for having the right to add it, including any personal data in it.</li>
        <li>You give us permission to store, process, display and back up your content, and to send it to the providers described in the Privacy Policy, only so that we can run the service for you.</li>
        <li>You can download your personal data and delete your account (see section 11).</li>
      </UL>

      <H id="use">9. Acceptable use</H>
      <P>Do not: break the law or others&apos; rights; upload anything harmful, such as malware; try to get into accounts or data that are not yours or to disrupt or overload the service; copy the service&apos;s data in bulk with automated tools; send spam or misleading listings through the marketplace; or put in content that is false, defamatory or infringes someone&apos;s rights. We may remove content or suspend accounts that break these rules.</P>

      <H id="plans">10. Plans and payment</H>
      <P>The service is currently free and nothing is charged. If we introduce paid plans, the price, billing period, renewal, cancellation and refund terms are set out on the <Link href="/pricing" className="underline">plans and subscription terms</Link> page, and we will not charge you without your clear agreement first.</P>

      <H id="changes">11. Changes, suspension and ending</H>
      <UL>
        <li><b>You can stop at any time</b> by deleting your account (Team &amp; Security → Your data). Your account is removed after a grace period of {retention.deletion_grace_days} days, during which signing in cancels the deletion. If you are the only person in your company, the company workspace is deleted too. Items you listed on the marketplace are removed with it.</li>
        <li><b>We may suspend or end</b> an account that breaks these Terms or puts others or the service at risk, and will tell you why where we can.</li>
        <li><b>We may change</b> the service or these Terms. For important changes we will tell you and ask you to accept the new Terms; if you do not accept, you can delete your account.</li>
      </UL>

      <H id="liability">12. Our responsibility</H>
      <P>Nothing in these Terms excludes or limits any responsibility that cannot lawfully be excluded or limited. Subject to that, to the extent the law allows: we are not responsible for loss of profit, lost contracts or tenders, loss of business, or indirect or consequential loss; and our total responsibility to you for all claims relating to the service is limited to the amount you paid us for the service in the 12 months before the claim. You are responsible for keeping your own copies of important records.</P>

      <H id="law">13. Governing law</H>
      <P>These Terms are governed by the laws of {c.country}, and the courts of {c.country} can decide disputes, without affecting any rights you have under the mandatory laws where you live. We would like the chance to resolve a problem with you first: please contact us.</P>

      <H id="contact">14. Contact</H>
      <P>{name}, {address}, {c.country}. Email: {email}.</P>
    </LegalPage>
  );
}
