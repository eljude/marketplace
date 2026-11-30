export type Category = { slug: string; label: string; icon: string };

// Keep in sync with the check constraint in supabase/schema.sql.
export const CATEGORIES: Category[] = [
  { slug: "vehicles", label: "Vehicles", icon: "🚗" },
  { slug: "property-rentals", label: "Property Rentals", icon: "🏠" },
  { slug: "apparel", label: "Apparel", icon: "👕" },
  { slug: "beauty-skincare", label: "Beauty & Skincare", icon: "💄" },
  { slug: "electronics", label: "Electronics", icon: "💻" },
  { slug: "entertainment", label: "Entertainment", icon: "🎮" },
  { slug: "family", label: "Family", icon: "👪" },
  { slug: "free-stuff", label: "Free Stuff", icon: "🎁" },
  { slug: "garden-outdoor", label: "Garden & Outdoor", icon: "🌿" },
  { slug: "hobbies", label: "Hobbies", icon: "🎨" },
  { slug: "home-goods", label: "Home Goods", icon: "🛋️" },
  { slug: "home-improvement", label: "Home Improvement", icon: "🔨" },
  { slug: "musical-instruments", label: "Musical Instruments", icon: "🎸" },
  { slug: "office-supplies", label: "Office Supplies", icon: "📎" },
  { slug: "pet-supplies", label: "Pet Supplies", icon: "🐾" },
  { slug: "sporting-goods", label: "Sporting Goods", icon: "⚽" },
  { slug: "toys-games", label: "Toys & Games", icon: "🧸" },
  { slug: "other", label: "Other", icon: "📦" },
];

export function getCategory(slug: string | null | undefined) {
  return CATEGORIES.find((c) => c.slug === slug);
}
