import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CreateListingForm from "@/components/CreateListingForm";
import SetupNotice from "@/components/SetupNotice";
import { LISTING_COLUMNS, supabase, type Listing } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit listing", robots: { index: false } };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditListingPage({ params }: PageProps<"/listings/[id]/edit">) {
  if (!supabase) {
    return (
      <div className="p-6">
        <SetupNotice />
      </div>
    );
  }
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const { data } = await supabase.from("listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle();
  const listing = data as unknown as Listing | null;
  if (!listing) notFound();

  return <CreateListingForm key={listing.id} listing={listing} />;
}
