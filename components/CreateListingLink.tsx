"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { getCategory } from "@/lib/categories";

/** "Create listing" link that carries the category being browsed, so the form preselects it. */
export default function CreateListingLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const category = pathname === "/" ? getCategory(params.get("category")) : undefined;
  return (
    <Link href={category ? `/sell?category=${category.slug}` : "/sell"} className={className}>
      {children}
    </Link>
  );
}
