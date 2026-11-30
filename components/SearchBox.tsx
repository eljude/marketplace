"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export default function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = pathname === "/" ? params.get("q") ?? "" : "";
  const [value, setValue] = useState(current);
  const [synced, setSynced] = useState(current);

  // Keep the box in sync when the URL changes (e.g. clicking a category or the logo).
  if (current !== synced) {
    setSynced(current);
    setValue(current);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(pathname === "/" ? params.toString() : "");
    const q = value.trim();
    if (q) next.set("q", q);
    else next.delete("q");
    const qs = next.toString();
    router.push(qs ? `/?${qs}` : "/");
  }

  return (
    <form onSubmit={submit} role="search" className="relative">
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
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
