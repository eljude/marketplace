"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

type Props = { prevHref: string | null; nextHref: string | null; backHref: string };

const btn =
  "absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-gray-900 shadow-lg backdrop-blur transition hover:scale-105 hover:bg-white";

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 6l6 6-6 6"} />
    </svg>
  );
}

/** Prev/next arrows over the photo, plus ← / → (and Esc to go back) on the keyboard. */
export default function ListingNav({ prevHref, nextHref, backHref }: Props) {
  const router = useRouter();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      // Don't hijack arrow keys while the user is typing (e.g. in the message box).
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;

      if (e.key === "ArrowLeft" && prevHref) router.push(prevHref, { scroll: false });
      else if (e.key === "ArrowRight" && nextHref) router.push(nextHref, { scroll: false });
      else if (e.key === "Escape") router.push(backHref);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prevHref, nextHref, backHref, router]);

  return (
    <>
      {prevHref && (
        <Link href={prevHref} scroll={false} className={`${btn} left-4`} aria-label="Previous listing" title="Previous (←)">
          <Chevron dir="left" />
        </Link>
      )}
      {nextHref && (
        <Link href={nextHref} scroll={false} className={`${btn} right-4`} aria-label="Next listing" title="Next (→)">
          <Chevron dir="right" />
        </Link>
      )}
    </>
  );
}
