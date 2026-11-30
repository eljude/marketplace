import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

function href(slug: string | null, q: string) {
  const p = new URLSearchParams();
  if (slug) p.set("category", slug);
  if (q) p.set("q", q);
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

const ALL = { slug: null, label: "All Listings", icon: "🛍️" };

export default function CategoryNav({ active, q }: { active: string | null; q: string }) {
  const items = [ALL, ...CATEGORIES];
  return (
    <>
      {/* Mobile / tablet: horizontal tabs */}
      <nav aria-label="Categories" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
        {items.map((c) => {
          const on = c.slug === active;
          return (
            <Link
              key={c.label}
              href={href(c.slug, q)}
              aria-current={on ? "page" : undefined}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                on ? "bg-brand text-white" : "bg-white text-gray-800 hover:bg-gray-200"
              }`}
            >
              {c.label}
            </Link>
          );
        })}
      </nav>

      {/* Desktop: sidebar */}
      <nav aria-label="Categories" className="hidden lg:block">
        <h2 className="mb-1 px-2 text-[17px] font-bold">Categories</h2>
        <ul className="space-y-0.5">
          {items.map((c) => {
            const on = c.slug === active;
            return (
              <li key={c.label}>
                <Link
                  href={href(c.slug, q)}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-[15px] font-medium transition ${
                    on ? "bg-brand/10 text-brand" : "text-gray-900 hover:bg-black/5"
                  }`}
                >
                  <span className={`grid size-8 place-items-center rounded-full text-base ${on ? "bg-brand/15" : "bg-black/5"}`} aria-hidden>
                    {c.icon}
                  </span>
                  {c.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
