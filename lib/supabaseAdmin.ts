import { createClient } from "@supabase/supabase-js";

// Server-only client with the service role key: bypasses RLS to write sellers/orders and mark listings sold.
// Never import this from a "use client" file.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

export const supabaseAdmin = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;

export type Seller = {
  email: string;
  stripe_account_id: string;
  charges_enabled: boolean;
  details_submitted: boolean;
};

export async function getSellerByEmail(email: string): Promise<Seller | null> {
  if (!supabaseAdmin) return null;
  const { data } = await supabaseAdmin
    .from("sellers")
    .select("email, stripe_account_id, charges_enabled, details_submitted")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  return (data as Seller | null) ?? null;
}
