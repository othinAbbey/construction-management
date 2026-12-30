import Link from "next/link";
import features from "../../lib/features.json";

export const getStaticPaths = () => ({ paths: features.map((f) => ({ params: { slug: f.slug } })), fallback: false });
export const getStaticProps = ({ params }) => ({ props: { feature: features.find((f) => f.slug === params.slug) } });

export default function Feature({ feature: f }) {
  const related = features.filter((x) => x.group === f.group && x.slug !== f.slug).slice(0, 4);
  return (
    <div className="bg-gray-100 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 pt-10">
        <nav aria-label="Breadcrumb" className="text-sm text-gray-500">
          <Link href="/features" className="inline-block py-2 hover:text-gray-800 underline">Features</Link> <span aria-hidden>/</span> <span>{f.group}</span>
        </nav>
        <h1 className="mt-2 text-4xl md:text-5xl font-extrabold text-gray-800">{f.name}</h1>
        <p className="mt-4 text-lg text-gray-600">{f.lead}</p>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10 space-y-10">
        {f.image && (
          <figure>
            <a href={`/tour/${f.image}.webp`} target="_blank" rel="noopener" aria-label="Open the screen full size">
              <img src={`/tour/${f.image}.webp`} width="1280" height="800" decoding="async" alt={f.imageAlt} className="w-full rounded-xl border border-gray-300 shadow-lg" />
            </a>
            <figcaption className="mt-2 text-sm text-gray-500">Sample data, not a real company.</figcaption>
          </figure>
        )}
        <section aria-labelledby="what-h">
          <h2 id="what-h" className="text-2xl font-bold text-gray-900">What you can do</h2>
          <ul className="mt-4 space-y-3 text-gray-700">
            {f.points.map((p) => <li key={p} className="flex gap-3"><span aria-hidden className="text-yellow-600">✔</span><span>{p}</span></li>)}
          </ul>
          {f.note && <p className="mt-6 rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm text-gray-700">{f.note}</p>}
        </section>

        {related.length > 0 && (
          <section aria-labelledby="rel-h">
            <h2 id="rel-h" className="text-2xl font-bold text-gray-900">Related</h2>
            <ul className="mt-4 grid sm:grid-cols-2 gap-4">
              {related.map((x) => (
                <li key={x.slug}><Link href={`/features/${x.slug}`} className="block h-full rounded-xl border bg-white p-4 hover:shadow-md transition"><span className="font-bold text-gray-900">{x.name}</span><span className="mt-1 block text-sm text-gray-600">{x.lead}</span></Link></li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="bg-black text-white py-12 text-center px-4">
        <h2 className="text-3xl font-bold text-yellow-400">Try it in your own workspace</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/pm/login?signup=1" className="rounded-md bg-yellow-500 px-6 py-3 font-semibold text-black hover:bg-yellow-400 transition">Create your company account</Link>
          <Link href="/tour" className="rounded-md border border-white/40 px-6 py-3 font-semibold text-white hover:border-yellow-400 hover:text-yellow-400 transition">Take the tour</Link>
          <Link href="/features" className="rounded-md border border-white/40 px-6 py-3 font-semibold text-white hover:border-yellow-400 hover:text-yellow-400 transition">All features</Link>
        </div>
      </div>
    </div>
  );
}
