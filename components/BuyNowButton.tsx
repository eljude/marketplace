"use client";

import { useFormStatus } from "react-dom";

/** Submit button for the Buy Now form; shows progress while we create the Stripe Checkout session. */
export default function BuyNowButton({ price }: { price: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-3 text-base font-bold text-white shadow-sm transition hover:bg-brand-dark disabled:opacity-70"
    >
      {pending ? (
        <>
          <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
          Opening checkout…
        </>
      ) : (
        <>Buy Now · {price}</>
      )}
    </button>
  );
}
