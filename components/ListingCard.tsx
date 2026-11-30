import Image from "next/image";
import Link from "next/link";
import type { Listing } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";

export default function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Link href={`/listings/${listing.id}`} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-200">
        <Image
          src={listing.image_url}
          alt={listing.title}
          fill
          sizes="(min-width: 1280px) 18vw, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 48vw"
          className="object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <div className="mt-2 px-0.5">
        <p className="text-[17px] font-bold leading-tight">{formatPrice(listing.price)}</p>
        <p className="mt-0.5 line-clamp-2 text-[15px] leading-snug text-gray-900">{listing.title}</p>
        {listing.location && <p className="mt-0.5 truncate text-[13px] text-gray-500">{listing.location}</p>}
      </div>
    </Link>
  );
}
