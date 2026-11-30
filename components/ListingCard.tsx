import Image from "next/image";
import Link from "next/link";
import type { Listing } from "@/lib/supabase";
import { getCategory } from "@/lib/categories";
import { formatPrice } from "@/lib/format";

export default function ListingCard({ listing, context = "" }: { listing: Listing; context?: string }) {
  const category = getCategory(listing.category);
  return (
    <Link href={`/listings/${listing.id}${context}`} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-200">
        <Image
          src={listing.image_url}
          alt={listing.title}
          fill
          sizes="(min-width: 1280px) 18vw, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 48vw"
          className={`object-cover transition duration-300 group-hover:scale-[1.03] ${listing.sold_at ? "opacity-60 grayscale-[40%]" : ""}`}
        />
        {listing.sold_at && (
          <span className="absolute top-2 left-2 rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold tracking-wide text-white uppercase shadow">
            Sold
          </span>
        )}
      </div>
      <div className="mt-2 px-0.5">
        <p className="text-[17px] font-bold leading-tight">{formatPrice(listing.price)}</p>
        <p className="mt-0.5 line-clamp-2 text-[15px] leading-snug text-gray-900">{listing.title}</p>
        {listing.location && <p className="mt-0.5 truncate text-[13px] text-gray-500">{listing.location}</p>}
        {category && (
          <span className="mt-1.5 inline-flex max-w-full items-center gap-1 truncate rounded-full bg-white px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-black/5">
            <span aria-hidden>{category.icon}</span>
            {category.label}
          </span>
        )}
      </div>
    </Link>
  );
}
