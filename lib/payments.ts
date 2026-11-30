import type Stripe from "stripe";
import { APP_TAG } from "./stripe";
import { supabaseAdmin } from "./supabaseAdmin";

/**
 * Records a paid Checkout Session as a paid order and marks its listing Sold.
 * Safe to call more than once (webhook + success page): every write is idempotent.
 * Returns false for sessions that aren't ours (the sandbox is shared) or aren't paid yet.
 */
export async function fulfillCheckout(session: Stripe.Checkout.Session, stripeAccountId: string) {
  if (!supabaseAdmin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  const listingId = session.metadata?.listing_id;
  if (session.metadata?.app !== APP_TAG || !listingId) return false;
  if (session.payment_status !== "paid") return false;

  const now = new Date().toISOString();
  const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;

  const { error: orderErr } = await supabaseAdmin.from("orders").upsert(
    {
      listing_id: listingId,
      stripe_account_id: stripeAccountId,
      stripe_session_id: session.id,
      stripe_payment_intent_id: paymentIntent,
      amount_total: session.amount_total ?? 0,
      application_fee: Number(session.metadata?.application_fee ?? 0),
      currency: session.currency ?? "usd",
      buyer_email: session.customer_details?.email ?? null,
      status: "paid",
      paid_at: now,
    },
    { onConflict: "stripe_session_id" },
  );
  if (orderErr) throw new Error(`Couldn't save order: ${orderErr.message}`);

  const { error: soldErr } = await supabaseAdmin.from("listings").update({ sold_at: now }).eq("id", listingId).is("sold_at", null);
  if (soldErr) throw new Error(`Couldn't mark listing sold: ${soldErr.message}`);
  return true;
}

/** Copies a connected account's onboarding status into our sellers table (unknown accounts are ignored). */
export async function syncSellerAccount(account: Stripe.Account) {
  if (!supabaseAdmin) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  const { error } = await supabaseAdmin
    .from("sellers")
    .update({
      charges_enabled: Boolean(account.charges_enabled),
      details_submitted: Boolean(account.details_submitted),
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_account_id", account.id);
  if (error) throw new Error(`Couldn't update seller: ${error.message}`);
}
