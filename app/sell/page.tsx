import type { Metadata } from "next";
import CreateListingForm from "@/components/CreateListingForm";
import SetupNotice from "@/components/SetupNotice";
import { getCategory } from "@/lib/categories";
import { isSupabaseConfigured } from "@/lib/supabase";

export const metadata: Metadata = { title: "Create listing" };
export const dynamic = "force-dynamic";

export default async function SellPage({ searchParams }: PageProps<"/sell">) {
  if (!isSupabaseConfigured) {
    return (
      <div className="p-6">
        <SetupNotice />
      </div>
    );
  }
  const sp = await searchParams;
  const initialCategory = getCategory(typeof sp.category === "string" ? sp.category : null)?.slug ?? "";
  return (
    <CreateListingForm
      // Remount when the category in the URL changes, so the preselection applies.
      key={initialCategory}
      initialCategory={initialCategory}
    />
  );
}
