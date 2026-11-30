import Link from "next/link";
import CategoryNav from "@/components/CategoryNav";
import ListingCard from "@/components/ListingCard";
import SetupNotice from "@/components/SetupNotice";
import { getCategory } from "@/lib/categories";
import { supabase, type Listing } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// PostgREST's or() filter uses , ( ) as syntax and % _ as wildcards: strip them from user input.
function cleanQuery(q: string) {
  return q.replace(/[,()%_\\*:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

async function getListings(category: string | null, q: string) {
  if (!supabase) return { listings: [] as Listing[], error: null };
  let query = supabase.from("listings").select("*").order("created_at", { ascending: false }).limit(120);
  if (category) query = query.eq("category", category);
  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  const { data, error } = await query;
  return { listings: (data ?? []) as Listing[], error };
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const rawCategory = typeof sp.category === "string" ? sp.category : null;
  const category = getCategory(rawCategory);
  const q = cleanQuery(typeof sp.q === "string" ? sp.q : "");

  const { listings, error } = await getListings(category?.slug ?? null, q);

  const heading = q
    ? `Results for “${q}”${category ? ` in ${category.label}` : ""}`
    : category?.label ?? "Today's picks";

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-4 lg:flex-row lg:gap-6">
      <aside className="lg:sticky lg:top-18 lg:h-[calc(100dvh-5rem)] lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:rounded-2xl lg:bg-white lg:p-3 lg:shadow-sm">
        <CategoryNav active={category?.slug ?? null} q={q} />
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h1 className="text-xl font-bold">{heading}</h1>
          {listings.length > 0 && (
            <span className="shrink-0 text-sm text-gray-500">
              {listings.length} listing{listings.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {!supabase ? (
          <SetupNotice />
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            Couldn&apos;t load listings: {error.message}
          </p>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
            <p className="text-4xl" aria-hidden>🛍️</p>
            <p className="mt-3 font-semibold">No listings here yet</p>
            <p className="mt-1 text-sm text-gray-500">
              {q ? "Try a different search term." : "Be the first to post something for sale."}
            </p>
            <Link href={category ? `/sell?category=${category.slug}` : "/sell"} className="mt-5 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
              Create listing
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
