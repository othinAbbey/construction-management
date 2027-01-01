import Link from "next/link";
import features from "../../lib/features.json";

const GROUPS = [...new Set(features.map((f) => f.group))];

export default function Features() {
  return (
    <div className="bg-gray-100 min-h-screen">
      <div className="pt-12 text-center px-4">
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800">What Buildsuite360 does</h1>
        <p className="max-w-3xl mx-auto mt-4 text-gray-600">
          Tenders, projects, schedules, costs, site records, quantities and subcontracts for construction companies in Uganda, in one private workspace.
          Pick a function to see what it does, or <Link href="/tour" className="underline font-semibold">take the tour</Link>.
        </p>
      </div>
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-12">
        {GROUPS.map((g) => (
          <section key={g} aria-labelledby={`g-${g.replace(/\W+/g, "-")}`}>
            <h2 id={`g-${g.replace(/\W+/g, "-")}`} className="text-2xl font-bold text-gray-900">{g}</h2>
            <ul className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {features.filter((f) => f.group === g).map((f) => (
                <li key={f.slug}>
                  <Link href={`/features/${f.slug}`} className="group block h-full rounded-xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                    <h3 className="text-lg font-bold text-gray-900 group-hover:text-yellow-700">{f.name}</h3>
                    <p className="mt-2 text-sm text-gray-600">{f.lead}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="max-w-6xl mx-auto px-4 pb-12 text-gray-700">
        <p className="rounded-xl border bg-white p-5">Looking for tenders? <Link href="/tenders-in-uganda" className="underline font-semibold">Uganda</Link>, <Link href="/tenders-in-kenya" className="underline font-semibold">Kenya</Link>, <Link href="/tenders-in-tanzania" className="underline font-semibold">Tanzania</Link> or <Link href="/tenders-today" className="underline font-semibold">tenders today</Link>.</p>
      </div>
      <div className="bg-black text-white py-14 text-center px-4">
        <h2 className="text-3xl font-bold text-yellow-400">Try it on your next tender</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/pm/login?signup=1" className="rounded-md bg-yellow-500 px-6 py-3 font-semibold text-black hover:bg-yellow-400 transition">Create your company account</Link>
          <Link href="/pricing" className="rounded-md border border-white/40 px-6 py-3 font-semibold text-white hover:border-yellow-400 hover:text-yellow-400 transition">See plans</Link>
        </div>
      </div>
    </div>
  );
}
