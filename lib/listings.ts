import { getCategory } from "./categories";

// PostgREST's or() filter uses , ( ) as syntax and % _ as wildcards: strip them from user input.
export function cleanQuery(q: string) {
  return q.replace(/[,()%_\\*:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export type ListFilters = { category: string | null; q: string };

/** Reads ?category= and ?q= the same way on every page. */
export function readFilters(sp: Record<string, string | string[] | undefined>): ListFilters {
  const category = getCategory(typeof sp.category === "string" ? sp.category : null)?.slug ?? null;
  const q = cleanQuery(typeof sp.q === "string" ? sp.q : "");
  return { category, q };
}

/** "?category=…&q=…" (or "") so a link keeps the list the user was browsing. */
export function filtersQuery({ category, q }: ListFilters) {
  const p = new URLSearchParams();
  if (category) p.set("category", category);
  if (q) p.set("q", q);
  const s = p.toString();
  return s ? `?${s}` : "";
}

type Filterable<T> = { eq(col: string, v: string): T; or(f: string): T };

export function applyFilters<T extends Filterable<T>>(query: T, { category, q }: ListFilters): T {
  let out = query;
  if (category) out = out.eq("category", category);
  if (q) out = out.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  return out;
}
