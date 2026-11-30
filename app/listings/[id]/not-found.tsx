import Link from "next/link";

export default function ListingNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="text-4xl" aria-hidden>🔍</p>
      <h1 className="mt-3 text-xl font-bold">Listing not found</h1>
      <p className="mt-1 text-sm text-gray-500">It may have been removed, or the link is wrong.</p>
      <Link href="/" className="mt-5 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
        Browse listings
      </Link>
    </div>
  );
}
