"use client";
import Link from "next/link";

const FEATURES = [
  ["Tenders", "Search open tenders, keep a pipeline, see what each notice requires, and check your company documents against it before you bid."],
  ["Projects", "Schedules, budgets, daily site logs, issues and approvals for every project, with a record of who changed what."],
  ["BOQ extraction", "Upload a drawing set as a PDF and get a checked, priced bill of quantities in Excel."],
  ["Materials and subcontracts", "Source materials, and post or find subcontract work on the marketplace."],
  ["On site, on a phone", "Capture site photos and logs from a phone, including when the connection drops, and sync when it returns."],
  ["AI that assists", "AI drafts and reads documents, and people check and decide. Nothing is sent or approved without a person."],
];

const VALUES = [
  "Your company's data stays your company's",
  "People make the decisions, software prepares them",
  "Plain, checked numbers you can defend in a bid",
  "Built for how construction is done in Uganda",
  "Security and data protection from the start",
];

export default function About() {
  return (
    <div className="bg-gray-100 min-h-screen">
      {/* HERO */}
      <div className="pt-12 text-center px-4">
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800">About Buildsuite360</h1>
        <p className="max-w-3xl mx-auto mt-4 text-gray-600">
          Buildsuite360 is a private workspace for construction companies in Uganda. It brings tenders,
          projects, bills of quantities, materials and subcontracts into one place.
        </p>
      </div>

      {/* WHAT IT IS */}
      <div className="max-w-6xl mx-auto px-4 py-16 grid md:grid-cols-2 gap-10">
        <div>
          <h2 className="text-2xl font-bold mb-3">Why it exists</h2>
          <p className="text-gray-600 leading-relaxed">
            Contractors win and lose work on paperwork: finding the right tender, getting the bid
            documents, meeting every requirement, pricing the job and then running it on time and on budget.
            Most of that lives in emails, spreadsheets and phones. Buildsuite360 puts it in one workspace
            so a small team can work with the care of a large one.
          </p>
          <p className="text-gray-600 mt-4 leading-relaxed">
            Each company has its own private space. Your tenders, projects, documents and prices are not
            visible to other companies.
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md border">
          <h2 className="text-2xl font-bold mb-4">What we stand for</h2>
          <ul className="space-y-3 text-gray-700">
            {VALUES.map((v) => <li key={v}>✔ {v}</li>)}
          </ul>
        </div>
      </div>

      {/* WHAT YOU CAN DO */}
      <div className="bg-black text-white py-16">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-yellow-400 mb-8 text-center">What you can do with it</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {FEATURES.map(([title, text]) => (
              <div key={title}>
                <h3 className="text-xl font-bold text-yellow-400 mb-2">{title}</h3>
                <p className="text-gray-300">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CALL TO ACTION */}
      <div className="py-16 text-center px-4">
        <h2 className="text-3xl font-bold text-gray-800 mb-3">See it for yourself</h2>
        <p className="max-w-2xl mx-auto text-gray-600">Create your company account and try it on a real tender or project.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/pm/login?signup=1" className="rounded-md bg-yellow-500 px-6 py-3 font-semibold text-black hover:bg-yellow-400 transition">Create your company account</Link>
          <Link href="/contact" className="rounded-md border border-gray-400 px-6 py-3 font-semibold text-gray-800 hover:bg-white transition">Contact us</Link>
        </div>
      </div>
    </div>
  );
}
