import Link from "next/link";
import { PRODUCT, useOrg } from "../lib/pm";

export default function SiteFooter() {
  const org = useOrg();
  return (
    <footer className="bg-black text-gray-400 print:hidden">
      <div className="max-w-7xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-3">
        <div>
          <div className="text-white font-bold tracking-widest text-sm">{org?.name || PRODUCT}</div>
          <p className="mt-2 text-sm">Project control, estimating, material sourcing and a subcontracts marketplace in one workspace.</p>
        </div>
        <div className="text-sm space-y-2">
          <div className="text-white font-semibold">Tools</div>
          <div><Link href="/features" className="inline-block py-2 hover:text-yellow-400">All features</Link></div>
          <div><Link href="/tenders-in-uganda" className="inline-block py-2 hover:text-yellow-400">Tenders in Uganda</Link></div>
          <div><Link href="/tenders-in-kenya" className="inline-block py-2 hover:text-yellow-400">Tenders in Kenya</Link></div>
          <div><Link href="/tenders-in-tanzania" className="inline-block py-2 hover:text-yellow-400">Tenders in Tanzania</Link></div>
          <div><Link href="/tenders-today" className="inline-block py-2 hover:text-yellow-400">Tenders today</Link></div>
          <div><Link href="/tour" className="inline-block py-2 hover:text-yellow-400">Take a tour</Link></div>
          <div><Link href="/pm/boq" className="inline-block py-2 hover:text-yellow-400">BOQ extraction</Link></div>
          <div><Link href="/pm" className="inline-block py-2 hover:text-yellow-400">Project manager</Link></div>
          <div><Link href="/pm/sourcing" className="inline-block py-2 hover:text-yellow-400">Material sourcing</Link></div>
          <div><Link href="/pm/subcontracts" className="inline-block py-2 hover:text-yellow-400">Subcontracts marketplace</Link></div>
          <div><Link href="/pm/calculator" className="inline-block py-2 hover:text-yellow-400">Quantity calculator</Link></div>
        </div>
        <div className="text-sm space-y-2">
          <div className="text-white font-semibold">Company</div>
          <div><Link href="/about" className="inline-block py-2 hover:text-yellow-400">About Buildsuite360</Link></div>
          <div><Link href="/company" className="inline-block py-2 hover:text-yellow-400">C &amp; A Contractors Limited</Link></div>
          <div><Link href="/services" className="inline-block py-2 hover:text-yellow-400">Construction services</Link></div>
          <div><Link href="/gallery" className="inline-block py-2 hover:text-yellow-400">Project gallery</Link></div>
          <div className="text-white font-semibold pt-2">Legal</div>
          <div><Link href="/legal/terms" className="inline-block py-2 hover:text-yellow-400">Terms of Service</Link></div>
          <div><Link href="/legal/privacy" className="inline-block py-2 hover:text-yellow-400">Privacy Policy</Link></div>
          <div><Link href="/legal/cookies" className="inline-block py-2 hover:text-yellow-400">Cookie Policy</Link></div>
          <div><Link href="/pricing" className="inline-block py-2 hover:text-yellow-400">Plans and subscription terms</Link></div>
          <div><Link href="/contact" className="inline-block py-2 hover:text-yellow-400">Contact</Link></div>
          <div><button type="button" onClick={() => window.dispatchEvent(new Event("bs:cookie-settings"))} className="inline-block py-2 hover:text-yellow-400">Cookie settings</button></div>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs">&copy; {new Date().getFullYear()} {org?.name || PRODUCT}. All rights reserved.</div>
    </footer>
  );
}
