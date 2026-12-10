import Link from "next/link";
import { useEffect, useState } from "react";
import { H, LegalPage, P, Table, UL, useController } from "../components/LegalPage";
import { API, money } from "../lib/pm";
import { useLegal } from "../lib/legal";

const LIMIT_LABEL = { boq_jobs_per_month: "BOQ extractions a month" };
const includes = (limits) => Object.entries(limits || {}).map(([k, v]) => `${v} ${LIMIT_LABEL[k] || k.replace(/_/g, " ")}`).join(", ") || "No usage limits";

/**
 * Plans and subscription terms. The plan list comes from the server, so this page can never promise a price or a limit the app does
 * not have. TODAY nothing is charged and no payment details are collected, and this page says so first, in plain words. The terms below
 * the table are the commitments that apply the day paid plans start; the owner must confirm them (docs/COMPLIANCE.md) before then.
 */
export default function Pricing() {
  const { terms_version } = useLegal();
  const { c, email } = useController();
  const [plans, setPlans] = useState(null);
  useEffect(() => { fetch(`${API}/api/plans`).then((r) => (r.ok ? r.json() : Promise.reject())).then(setPlans).catch(() => setPlans([])); }, []);
  return (
    <LegalPage title="Plans and subscription terms" version={terms_version}
      intro={<>Short version: <b>{c.product} is free today. We do not charge anyone, and we do not hold anyone&apos;s card or payment details.</b> If that changes, we will tell you first and you will have to agree before anything is charged.</>}>

      <H id="today">What you pay today</H>
      <P><b>Nothing.</b> Every account is on the Free plan. There is no trial that turns into a paid plan, and nothing renews. You do not need a card to sign up.</P>

      <H id="plans">The plans</H>
      {plans === null ? <P>Loading the plans...</P> : (
        <Table head={["Plan", "Price", "Includes"]} rows={plans.map((p) => [<b key="n">{p.name}</b>, p.price_monthly > 0 ? `${p.currency} ${money(p.price_monthly)} per month` : p.code === "free" ? "Free" : "Free for now. Price to be announced", includes(p.limits)])} />
      )}
      <P>Limits shown are the ones the service applies. A plan marked &ldquo;price to be announced&rdquo; cannot be bought yet.</P>

      <H id="rules">If we introduce paid plans</H>
      <P>These are the rules we will follow. They apply from the day a paid plan is offered.</P>
      <UL>
        <li><b>You see the full price first.</b> The price, what it includes, how often you are billed, and any tax (for example VAT) are shown in Uganda shillings, as one total, before you pay.</li>
        <li><b>You must agree before anything is charged.</b> We will never move you to a paid plan, or start charging, without your clear, separate agreement. Free stays free.</li>
        <li><b>Renewal.</b> If a plan renews automatically, we say so next to the price before you buy, with the renewal date, and we email you before each renewal.</li>
        <li><b>Cancel any time, as easily as you joined.</b> You cancel in <b>Plan &amp; Billing</b>, in a few clicks, with no fee and no phone call. You keep the paid features until the end of the period you already paid for, and you are not charged again.</li>
        <li><b>Refunds.</b> If we charge you by mistake, or you are charged twice, we refund it. Apart from that, and your rights under the law, a payment for a period already started is not refunded when you cancel.</li>
        <li><b>Price changes.</b> We give you at least 30 days&apos; notice, by email, before a price you pay goes up, and you can cancel before it takes effect.</li>
        <li><b>If a payment fails,</b> we tell you and give you time to fix it, then move you to the Free plan. We do not delete your data because a payment failed.</li>
        <li><b>Your data is yours on any plan.</b> You can always download it and delete your account (see the <Link href="/legal/privacy" className="underline">Privacy Policy</Link>).</li>
      </UL>

      <H id="contact">Questions</H>
      <P>Ask about plans or billing at {email}. These terms are part of the <Link href="/legal/terms" className="underline">Terms of Service</Link>.</P>
    </LegalPage>
  );
}
