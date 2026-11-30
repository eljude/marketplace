"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

const DEBOUNCE_MS = 300;

export default function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const onHome = pathname === "/";
  const current = onHome ? params.get("q") ?? "" : "";
  const [value, setValue] = useState(current);
  const [synced, setSynced] = useState(current);
  const [pending, startTransition] = useTransition();
  // The last query this box put in the URL, so its own (slightly late) echo doesn't overwrite newer typing.
  const [requested, setRequested] = useState(current);

  // Keep the box in sync when the URL changes elsewhere (a category click, the logo, Back).
  // Compare trimmed so a trailing space you're still typing isn't wiped out.
  if (current !== synced) {
    setSynced(current);
    if (current !== value.trim() && current !== requested) setValue(current);
  }

  function urlFor(q: string) {
    const next = new URLSearchParams(onHome ? params.toString() : "");
    if (q) next.set("q", q);
    else next.delete("q");
    const qs = next.toString();
    return qs ? `/?${qs}` : "/";
  }

  // Filter as you type on the home page (debounced). Elsewhere, Enter takes you to results.
  useEffect(() => {
    if (!onHome) return;
    const q = value.trim();
    if (q === current) return;
    const t = setTimeout(() => {
      setRequested(q);
      startTransition(() => router.replace(urlFor(q), { scroll: false }));
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
    // urlFor reads params/onHome, which are already covered by `current`/`onHome`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, current, onHome]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setRequested(value.trim());
    router.push(urlFor(value.trim()));
  }

  return (
    <form onSubmit={submit} role="search" className="relative">
      {pending ? (
        <span className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 animate-spin rounded-full border-2 border-gray-300 border-t-brand" aria-hidden />
      ) : (
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      )}
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search Marketplace"
        aria-label="Search listings"
        className="h-10 w-full rounded-full bg-surface pr-4 pl-10 text-sm outline-none ring-brand/40 placeholder:text-gray-500 focus:bg-white focus:ring-2"
      />
    </form>
  );
}
