import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { fulfillCheckout } from "@/lib/payments";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

type OrderRow = {
  id: string;
  status: string;
  amount_total: number;
  stripe_account_id: string;
  buyer_email: string | null;
  listings: { id: string; title: string; image_url: string } | null;
};

async function loadOrder(sessionId: string) {
  if (!supabaseAdmin) return null;
  const { data } = await supabaseAdmin
    .from("orders")
    .select("id, status, amount_total, stripe_account_id, buyer_email, listings(id, title, image_url)")
    .eq("stripe_session_id", sessionId)
    .maybeSingle();
  return data as unknown as OrderRow | null;
}

export default async function OrderSuccessPage({ searchParams }: PageProps<"/orders/success">) {
  const sp = await searchParams;
  const sessionId = typeof sp.session_id === "string" && /^cs_[A-Za-z0-9_]+$/.test(sp.session_id) ? sp.session_id : null;
  let order = sessionId ? await loadOrder(sessionId) : null;

  // If the buyer beats the webhook here, confirm with Stripe directly (fulfillment is idempotent).
  if (order && order.status !== "paid" && stripe && sessionId) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {}, { stripeAccount: order.stripe_account_id });
      if (await fulfillCheckout(session, order.stripe_account_id)) order = await loadOrder(sessionId);
    } catch (err) {
      console.error("Couldn't confirm session on success page", err);
    }
  }

  const paid = order?.status === "paid";

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
        {!order ? (
          <>
            <p className="text-5xl" aria-hidden>🔍</p>
            <h1 className="mt-3 text-xl font-bold">Order not found</h1>
            <p className="mt-2 text-sm text-gray-600">We couldn&apos;t find this order. If you were charged, contact the seller.</p>
          </>
        ) : (
          <>
            <p className="text-5xl" aria-hidden>
              {paid ? "✅" : "⏳"}
            </p>
            <h1 className="mt-3 text-2xl font-bold">{paid ? "Payment successful!" : "Payment processing…"}</h1>
            <p className="mt-2 text-sm text-gray-600">
              {paid
                ? `Thanks for your purchase${order.buyer_email ? `. A receipt goes to ${order.buyer_email}` : ""}. The seller has been paid and the item is marked Sold.`
                : "Your payment is still being confirmed. Refresh this page in a moment."}
            </p>

            {order.listings && (
              <Link
                href={`/listings/${order.listings.id}`}
                className="mt-5 flex items-center gap-3 rounded-xl bg-surface p-3 text-left transition hover:bg-gray-200"
              >
                <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-gray-200">
                  <Image src={order.listings.image_url} alt="" fill sizes="64px" className="object-cover" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{order.listings.title}</span>
                  <span className="block text-sm text-gray-600">{formatPrice(order.amount_total / 100)}</span>
                  <span className="block text-xs text-gray-500">Order {order.id.slice(0, 8)}</span>
                </span>
              </Link>
            )}
          </>
        )}
        <Link href="/" className="mt-5 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
          Keep browsing
        </Link>
      </div>
    </main>
  );
}
