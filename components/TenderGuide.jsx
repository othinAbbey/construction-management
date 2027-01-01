import Link from "next/link";
import guides from "../lib/tender-guides.json";

/** A guide to finding and bidding for tenders (content in lib/tender-guides.json). Outside links are to the official sources. */
export default function TenderGuide({ slug }) {
  const g = guides.find((x) => x.slug === slug);
  const others = guides.filter((x) => x.slug !== slug);
  return (
    <div className="bg-gray-100 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 pt-12">
        <h1 className="text-3xl md:text-5xl font-extrabold text-gray-800">{g.h1}</h1>
        <p className="mt-4 text-lg text-gray-600">{g.intro}</p>
      </div>
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-10">
        <section aria-labelledby="portals-h">
          <h2 id="portals-h" className="text-2xl font-bold text-gray-900">Official places to look</h2>
          <ul className="mt-4 grid sm:grid-cols-2 gap-4">
            {g.portals.map((p) => (
              <li key={p.url} className="rounded-xl border bg-white p-4">
                <a href={p.url} target="_blank" rel="noopener" className="font-bold text-gray-900 underline">{p.name}</a>
                <p className="mt-1 text-sm text-gray-600">{p.note}</p>
              </li>
            ))}
          </ul>
        </section>
        {g.sections.map((s) => (
          <section key={s.h} aria-label={s.h}>
            <h2 className="text-2xl font-bold text-gray-900">{s.h}</h2>
            {(s.p || []).map((t) => <p key={t} className="mt-3 text-gray-700">{t}</p>)}
            {s.list && <ul className="mt-3 space-y-2 text-gray-700">{s.list.map((i) => <li key={i} className="flex gap-3"><span aria-hidden className="text-yellow-600">✔</span><span>{i}</span></li>)}</ul>}
          </section>
        ))}
        <section aria-labelledby="help-h" className="rounded-xl border border-yellow-300 bg-yellow-50 p-6">
          <h2 id="help-h" className="text-2xl font-bold text-gray-900">How Buildsuite360 helps</h2>
          <p className="mt-3 text-gray-700">{g.help}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/pm/login?signup=1" className="rounded-md bg-yellow-500 px-5 py-3 font-semibold text-black hover:bg-yellow-400 transition">Create your company account</Link>
            <Link href="/features/find-tenders" className="rounded-md border border-gray-400 px-5 py-3 font-semibold text-gray-800 hover:bg-white transition">How tender search works</Link>
            <Link href="/tour" className="rounded-md border border-gray-400 px-5 py-3 font-semibold text-gray-800 hover:bg-white transition">Take the tour</Link>
          </div>
        </section>
        <p className="text-sm text-gray-500">Portals, rules and deadlines change. Always confirm them on the official site and in the bid documents before you bid. Buildsuite360 is not affiliated with these portals.</p>
        <nav aria-label="Other tender guides">
          <h2 className="text-xl font-bold text-gray-900">More tender guides</h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {others.map((o) => <li key={o.slug}><Link href={`/${o.slug}`} className="inline-block rounded-md border bg-white px-4 py-3 text-sm font-semibold hover:shadow">{o.h1.split(":")[0]}</Link></li>)}
          </ul>
        </nav>
      </div>
    </div>
  );
}
