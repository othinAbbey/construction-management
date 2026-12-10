import Head from "next/head";
import { longDate, useLegal } from "../lib/legal";

/** The layout and small building blocks the legal pages share: plain, readable, built for long text. */
export function LegalPage({ title, version, intro, sections, children }) {
  return (
    <div className="bg-white">
      <Head><title>{`${title} · Buildsuite360`}</title></Head>
      <div className="mx-auto max-w-3xl px-4 py-12">
        <p className="text-sm font-medium text-gray-500">Legal</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900">{title}</h1>
        <p className="mt-2 text-sm text-gray-500">Version {version} · effective {longDate(version)}</p>
        {intro && <p className="mt-5 text-lg leading-relaxed text-gray-700">{intro}</p>}
        {sections && (
          <nav aria-label="On this page" className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
            <div className="mb-2 font-semibold text-gray-800">On this page</div>
            <ol className="columns-1 gap-8 space-y-1 sm:columns-2">{sections.map(([id, label]) => <li key={id}><a href={`#${id}`} className="text-gray-700 underline-offset-2 hover:underline">{label}</a></li>)}</ol>
          </nav>
        )}
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}
export const H = ({ id, children }) => <h2 id={id} className="mt-10 scroll-mt-24 text-xl font-bold text-gray-900">{children}</h2>;
export const P = ({ children }) => <p className="mt-3 leading-relaxed text-gray-700">{children}</p>;
export const UL = ({ children }) => <ul className="mt-3 list-disc space-y-1.5 pl-6 leading-relaxed text-gray-700">{children}</ul>;
export const Table = ({ head, rows }) => (
  <div className="mt-4 overflow-x-auto rounded-lg border border-gray-200">
    <table className="w-full text-left text-sm">
      <thead className="bg-gray-50 text-gray-600"><tr>{head.map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-gray-200 text-gray-700">{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
);
/** A detail the owner has to fill in on the server. When it is missing it shows as an obvious gap, never as a made-up value. */
export const Fill = ({ value, what }) => (value
  ? <span>{value}</span>
  : <mark className="rounded bg-yellow-200 px-1 text-gray-900" title="Not set yet on the server">[{what} to be completed]</mark>);

/** The controller's identity as a sentence fragment, used across the legal texts. */
export function useController() {
  const { controller: c } = useLegal();
  return {
    c,
    name: <Fill value={c.name} what="company name" />,
    email: <Fill value={c.email} what="contact email" />,
    address: <Fill value={c.address} what="registered address" />,
  };
}
