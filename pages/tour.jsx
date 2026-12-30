import Link from "next/link";
import TourDemo from "../components/TourDemo";

const TENDER = [
  { img: "tender-1", heading: "See how to get the bid documents", caption: "Open a tender in your pipeline. The card says how the documents are obtained (by email, from a website, or in person), whether there is a fee, when it closes, and what bid security and site visit the notice asks for.", alt: "Buildsuite360 tender panel showing how to get the bid documents, the closing date, bid security, site visit and document fee" },
  { img: "tender-2", heading: "Work out what the bid will cost", caption: "One button takes the document fee, bid security and site visit from the notice and totals them by currency. Money that comes back if you do not win is shown apart from money spent for good. You add the rest, such as bank charges.", alt: "Cost of this bid panel listing the document fee, bid security and site visit with totals in UGX" },
  { img: "tender-3", heading: "Tick off the requirements", caption: "The requirements in the notice become a checklist grouped by type: registration, money, technical and dates. Give each one a due date and a note, and see how ready your company is before you submit.", alt: "Bid checklist with requirements such as tax clearance, audited accounts, similar works and site visit certificate" },
];
const SCHEDULE = [
  { img: "schedule-1", heading: "Plan the work on a Gantt chart", caption: "Tasks with durations, start and finish dates and percent complete, drawn as bars. Red bars are the critical path, the tasks with no float.", alt: "Gantt schedule of a sample building project in weeks, with task bars and percent complete" },
  { img: "schedule-2", heading: "Zoom in to days", caption: "Switch the view to days to plan the next fortnight on site. Drag a bar to move a task or its right edge to change its length.", alt: "The same schedule zoomed to days" },
  { img: "schedule-3", heading: "Zoom out to months", caption: "Zoom out to months to see the whole programme at once, and set a baseline to compare the plan against what actually happens.", alt: "The same schedule zoomed out to months" },
];
const MORE = [
  ["BOQ extraction", "Upload a drawing set as a PDF and get a checked, priced bill of quantities in Excel, using your own rates."],
  ["Material rates and sourcing", "Compare material prices by district and keep your suppliers in one list."],
  ["Subcontracts marketplace", "Post subcontract work or list your team's availability. Other companies apply, ask a question or contact you. Your own projects and tenders stay private."],
  ["Site work from a phone", "Record site logs and photos on a phone, including when the signal drops. They sync when it returns."],
];

export default function Tour() {
  return (
    <div className="bg-gray-100 min-h-screen">
      <div className="pt-12 text-center px-4">
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800">Take a tour of Buildsuite360</h1>
        <p className="max-w-3xl mx-auto mt-4 text-gray-600">
          See how contractors in Uganda find tenders, check what a bid needs, plan projects and keep costs under control, without signing in.
          Every screen below is the real app showing made-up sample data.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/pm/login?signup=1" className="rounded-md bg-yellow-500 px-6 py-3 font-semibold text-black hover:bg-yellow-400 transition">Create your company account</Link>
          <Link href="/pricing" className="rounded-md border border-gray-400 px-6 py-3 font-semibold text-gray-800 hover:bg-white transition">See plans</Link>
        </div>
      </div>

      <TourDemo id="tender" title="From tender notice to a bid you can defend" steps={TENDER} />

      <div className="bg-white border-y">
        <section aria-labelledby="glance-h" className="max-w-6xl mx-auto px-4 py-12 grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <h2 id="glance-h" className="text-2xl sm:text-3xl font-bold text-gray-900">Every project at a glance</h2>
            <p className="mt-3 text-gray-600">The dashboard shows active projects, open tasks and issues, and how much of the budget is spent, with a flag on any project that needs attention. Your team sees only your own company's work.</p>
          </div>
          <a href="/tour/dashboard.webp" target="_blank" rel="noopener" aria-label="Open the dashboard screen full size"><img src="/tour/dashboard.webp" width="1280" height="800" loading="lazy" decoding="async" alt="Buildsuite360 dashboard with active projects, open tasks, open issues and spend against budget" className="w-full rounded-xl border border-gray-300 shadow-lg" /></a>
        </section>
      </div>

      <TourDemo id="schedule" title="Plan the programme and keep it on track" steps={SCHEDULE} />

      <div className="bg-white border-y">
        <section aria-labelledby="costs-h" className="max-w-6xl mx-auto px-4 py-12 grid lg:grid-cols-2 gap-8 items-center">
          <a href="/tour/budget.webp" target="_blank" rel="noopener" aria-label="Open the budget screen full size" className="order-2 lg:order-1"><img src="/tour/budget.webp" width="1280" height="800" loading="lazy" decoding="async" alt="Budget and costs page with spend against budget for each project and a list of recorded costs" className="w-full rounded-xl border border-gray-300 shadow-lg" /></a>
          <div className="order-1 lg:order-2">
            <h2 id="costs-h" className="text-2xl sm:text-3xl font-bold text-gray-900">Costs against budget, from a receipt photo</h2>
            <p className="mt-3 text-gray-600">Record costs by project and category and watch spend against budget. Take a photo of a receipt and the AI fills in the cost for you to check before it is saved.</p>
          </div>
        </section>
      </div>

      <section aria-labelledby="more-h" className="max-w-6xl mx-auto px-4 py-12">
        <h2 id="more-h" className="text-2xl sm:text-3xl font-bold text-gray-900">And more in the same workspace</h2>
        <div className="mt-6 grid sm:grid-cols-2 gap-6">
          {MORE.map(([t, d]) => (
            <div key={t} className="rounded-xl border bg-white p-6">
              <h3 className="text-lg font-bold text-gray-900">{t}</h3>
              <p className="mt-2 text-gray-600">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-gray-500">AI reads documents and drafts text. People check it and decide. Always check an AI reading against the original notice before you bid.</p>
      </section>

      <div className="bg-black text-white py-14 text-center px-4">
        <h2 className="text-3xl font-bold text-yellow-400">Try it on your next tender</h2>
        <p className="max-w-2xl mx-auto mt-3 text-gray-300">Create your company account and add a real tender or project. If you have questions first, get in touch.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/pm/login?signup=1" className="rounded-md bg-yellow-500 px-6 py-3 font-semibold text-black hover:bg-yellow-400 transition">Create your company account</Link>
          <Link href="/contact" className="rounded-md border border-white/40 px-6 py-3 font-semibold text-white hover:border-yellow-400 hover:text-yellow-400 transition">Contact us</Link>
        </div>
      </div>
    </div>
  );
}
