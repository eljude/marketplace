import type { Metadata } from "next";
import Link from "next/link";
import { syncSellerAccount } from "@/lib/payments";
import { stripe } from "@/lib/stripe";
import { getSellerByEmail } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Stripe onboarding" };

/** Stripe sends the seller back here after onboarding; we re-check the account so the page is accurate right away. */
export default async function ConnectReturnPage({ searchParams }: PageProps<"/connect/return">) {
  const sp = await searchParams;
  const email = typeof sp.email === "string" ? sp.email.trim().toLowerCase() : "";
  let seller = email ? await getSellerByEmail(email) : null;

  if (seller && stripe) {
    const account = await stripe.accounts.retrieve(seller.stripe_account_id);
    await syncSellerAccount(account);
    seller = { ...seller, charges_enabled: Boolean(account.charges_enabled), details_submitted: Boolean(account.details_submitted) };
  }

  const done = Boolean(seller?.charges_enabled);

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-5xl" aria-hidden>
          {done ? "🎉" : "⏳"}
        </p>
        <h1 className="mt-3 text-xl font-bold">{done ? "You're ready to get paid!" : "Onboarding isn't finished yet"}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {!seller
            ? "We couldn't find a Stripe account for this email."
            : done
              ? `Every listing with ${email} now shows a Buy Now button. Payments go to your Stripe account, minus the marketplace fee.`
              : seller.details_submitted
                ? "Stripe is still reviewing your details. Buy Now turns on automatically once it's approved."
                : "Stripe still needs a few details before you can accept payments."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {!done && (
            <Link
              href={`/connect?email=${encodeURIComponent(email)}`}
              className="rounded-lg bg-[#635bff] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5249e0]"
            >
              Continue onboarding
            </Link>
          )}
          <Link href="/" className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-200">
            Browse listings
          </Link>
        </div>
      </div>
    </main>
  );
}
