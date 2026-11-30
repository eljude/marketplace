import Link from "next/link";
import { Suspense } from "react";
import CreateListingLink from "./CreateListingLink";
import Logo from "./Logo";
import SearchBox from "./SearchBox";

const createClass =
  "flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark sm:px-4";
const createLabel = (
  <>
    <span className="text-lg leading-none" aria-hidden>+</span>
    <span className="hidden sm:inline">Create listing</span>
    <span className="sm:hidden">Sell</span>
  </>
);

export default function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-4">
        <Logo />
        <div className="mx-auto w-full max-w-xl">
          <Suspense fallback={<div className="h-10 rounded-full bg-surface" />}>
            <SearchBox />
          </Suspense>
        </div>
        <Link
          href="/connect"
          className="hidden shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 md:block"
        >
          Get paid
        </Link>
        <Suspense
          fallback={
            <Link href="/sell" className={createClass}>
              {createLabel}
            </Link>
          }
        >
          <CreateListingLink className={createClass}>{createLabel}</CreateListingLink>
        </Suspense>
      </div>
    </header>
  );
}
