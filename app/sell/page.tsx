import type { Metadata } from "next";
import CreateListingForm from "@/components/CreateListingForm";
import SetupNotice from "@/components/SetupNotice";
import { isSupabaseConfigured } from "@/lib/supabase";

export const metadata: Metadata = { title: "Create listing" };

export default function SellPage() {
  if (!isSupabaseConfigured) {
    return (
      <div className="p-6">
        <SetupNotice />
      </div>
    );
  }
  return <CreateListingForm />;
}
