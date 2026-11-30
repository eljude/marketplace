"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { editLink, getEditKey, subscribeEditKeys } from "@/lib/editKeys";

/** Shown only in the browser that created the listing (or opened its private edit link). */
export default function OwnerActions({ listingId }: { listingId: string }) {
  const key = useSyncExternalStore(
    subscribeEditKeys,
    () => getEditKey(listingId),
    () => null,
  );
  const [copied, setCopied] = useState(false);

  if (!key) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(editLink(listingId, key!));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy your private edit link:", editLink(listingId, key!));
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-brand/20 bg-brand/5 p-3">
      <p className="text-sm font-semibold text-gray-900">You&apos;re the seller of this listing</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link
          href={`/listings/${listingId}/edit`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
          Edit listing
        </Link>
        <button
          type="button"
          onClick={copy}
          className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 ring-1 ring-black/10 transition hover:bg-gray-50"
        >
          {copied ? "Link copied ✓" : "Copy private edit link"}
        </button>
      </div>
      <p className="mt-2 text-xs text-gray-500">Keep the link private. Anyone who has it can edit this listing. Use it to edit from another device.</p>
    </div>
  );
}
