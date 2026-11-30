import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!, { auth: { persistSession: false } })
  : null;

export const IMAGE_BUCKET = "listing-images";

// Explicit columns (not *) so a listing's edit-key hash is never sent to browsers.
export const LISTING_COLUMNS =
  "id, title, description, price, category, seller_email, seller_name, location, image_url, created_at, sold_at";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type Listing = {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  seller_email: string;
  seller_name: string | null;
  location: string | null;
  image_url: string;
  created_at: string;
  sold_at: string | null;
};
