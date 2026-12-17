import Link from "next/link";

/** Our own "not found" page, so an unknown address shows nothing about how the site is built. */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-gray-600">That address does not exist.</p>
      <Link href="/" className="mt-6 inline-block rounded-md bg-yellow-500 px-5 py-2.5 font-semibold text-black hover:bg-yellow-400">Go to the home page</Link>
    </main>
  );
}
