import Link from "next/link";

/** Our own error page: a short, friendly message, with no technical detail. */
export default function ServerError() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="mt-3 text-gray-600">Please try again in a moment.</p>
      <Link href="/" className="mt-6 inline-block rounded-md bg-yellow-500 px-5 py-2.5 font-semibold text-black hover:bg-yellow-400">Go to the home page</Link>
    </main>
  );
}
