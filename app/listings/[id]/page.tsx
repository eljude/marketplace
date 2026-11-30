import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import ListingNav from "@/components/ListingNav";
import MessageSellerForm from "@/components/MessageSellerForm";
import BuyNowButton from "@/components/BuyNowButton";
import OwnerActions from "@/components/OwnerActions";
import { MIN_CHARGE_CENTS, toCents } from "@/lib/stripe";
import { getSellerByEmail } from "@/lib/supabaseAdmin";
import { applyFilters, filtersQuery, readFilters, type ListFilters } from "@/lib/listings";
import SetupNotice from "@/components/SetupNotice";
import { getCategory } from "@/lib/categories";
import { formatPrice, timeAgo } from "@/lib/format";
import { LISTING_COLUMNS, supabase, type Listing } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getListing = cache(async (id: string) => {
  if (!supabase || !UUID_RE.test(id)) return null;
  const { data } = await supabase.from("listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle();
  return (data as unknown as Listing | null) ?? null;
});

/** The listings either side of this one, in the home grid's order (newest first) with the same filters. */
async function getNeighbors(listing: Listing, filters: ListFilters) {
  if (!supabase) return { prevId: null, nextId: null };
  const newer = applyFilters(
    supabase.from("listings").select("id").gt("created_at", listing.created_at).order("created_at", { ascending: true }).limit(1),
    filters,
  );
  const older = applyFilters(
    supabase.from("listings").select("id").lt("created_at", listing.created_at).order("created_at", { ascending: false }).limit(1),
    filters,
  );
  const [prev, next] = await Promise.all([newer, older]);
  return { prevId: (prev.data?.[0]?.id as string | undefined) ?? null, nextId: (next.data?.[0]?.id as string | undefined) ?? null };
}

export async function generateMetadata({ params }: PageProps<"/listings/[id]">): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) return { title: "Listing not found" };
  return {
    title: listing.title,
    description: listing.description.slice(0, 160),
    openGraph: { images: [listing.image_url] },
  };
}

export default async function ListingPage({ params, searchParams }: PageProps<"/listings/[id]">) {
  if (!supabase) {
    return (
      <div className="p-6">
        <SetupNotice />
      </div>
    );
  }
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) notFound();

  const filters = readFilters(await searchParams);
  const context = filtersQuery(filters);
  const { prevId, nextId } = await getNeighbors(listing, filters);
  const backHref = `/${context}`;

  const category = getCategory(listing.category);
  const sellerName = listing.seller_name?.trim() || listing.seller_email.split("@")[0];

  // Buy Now only for unsold listings whose seller finished Stripe onboarding.
  const sp = await searchParams;
  const checkoutError = typeof sp.checkout_error === "string" ? sp.checkout_error.slice(0, 200) : null;
  const sold = Boolean(listing.sold_at);
  const seller = sold ? null : await getSellerByEmail(listing.seller_email);
  const canBuy = !sold && Boolean(seller?.charges_enabled) && toCents(listing.price) >= MIN_CHARGE_CENTS;

  return (
    <div className="mx-auto max-w-[1600px] lg:grid lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[1fr_400px]">
      {/* Photo */}
      <section className="relative h-[55vh] overflow-hidden bg-neutral-900 lg:h-full">
        <Image src={listing.image_url} alt="" fill sizes="10vw" className="scale-110 object-cover opacity-40 blur-2xl" aria-hidden />
        <Image src={listing.image_url} alt={listing.title} fill priority sizes="(min-width: 1024px) 70vw, 100vw" className="object-contain" />
        <ListingNav
          prevHref={prevId ? `/listings/${prevId}${context}` : null}
          nextHref={nextId ? `/listings/${nextId}${context}` : null}
          backHref={backHref}
        />
        <Link
          href={backHref}
          className="absolute top-4 left-4 z-10 grid size-10 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/70"
          aria-label="Back to listings"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
      </section>

      {/* Details */}
      <aside className="bg-white lg:overflow-y-auto lg:border-l lg:border-black/5">
        <div className="space-y-5 p-5">
          <div>
            <h1 className="text-2xl leading-tight font-bold break-words">{listing.title}</h1>
            <p className="mt-1 flex items-center gap-2 text-xl font-semibold">
              <span className={sold ? "text-gray-400 line-through" : ""}>{formatPrice(listing.price)}</span>
              {sold && <span className="rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold tracking-wide text-white uppercase">Sold</span>}
            </p>
            <p className="mt-1.5 text-sm text-gray-500">
              Listed {timeAgo(listing.created_at)}
              {listing.location ? ` in ${listing.location}` : ""}
            </p>
            {category && (
              <Link
                href={`/?category=${category.slug}`}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-sm font-medium hover:bg-gray-200"
              >
                <span aria-hidden>{category.icon}</span>
                {category.label}
              </Link>
            )}
            {canBuy && (
              <form action="/api/stripe/checkout" method="post" className="mt-4">
                <input type="hidden" name="listingId" value={listing.id} />
                <BuyNowButton price={formatPrice(listing.price)} />
                <p className="mt-1.5 text-center text-xs text-gray-500">Secure checkout by Stripe · test mode</p>
              </form>
            )}
            {sold && (
              <p className="mt-4 rounded-xl bg-gray-100 p-3 text-sm font-medium text-gray-700">This item has been sold.</p>
            )}
            {checkoutError && !sold && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                {checkoutError}
              </p>
            )}
            <OwnerActions listingId={listing.id} sellerEmail={listing.seller_email} paymentsEnabled={Boolean(seller?.charges_enabled) || sold} />
          </div>

          <div className="border-t border-black/5 pt-4">
            <h2 className="font-bold">Details</h2>
            <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line text-gray-800 break-words">
              {listing.description || <span className="text-gray-400">No description provided.</span>}
            </p>
          </div>

          <div className="border-t border-black/5 pt-4">
            <h2 className="font-bold">Seller information</h2>
            <div className="mt-3 flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand/10 text-lg font-bold text-brand uppercase" aria-hidden>
                {sellerName.charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{sellerName}</p>
                <a href={`mailto:${listing.seller_email}`} className="block truncate text-sm text-brand hover:underline">
                  {listing.seller_email}
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-black/5 pt-4">
            <MessageSellerForm listingId={listing.id} />
          </div>
        </div>
      </aside>
    </div>
  );
}
