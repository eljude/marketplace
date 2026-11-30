import { LISTING_COLUMNS, supabase, type Listing } from "@/lib/supabase";
import { APP_TAG, MIN_CHARGE_CENTS, platformFee, siteOrigin, stripe, toCents } from "@/lib/stripe";
import { getSellerByEmail, supabaseAdmin } from "@/lib/supabaseAdmin";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Buy Now: a plain HTML form posts here; we answer with a redirect to Stripe Checkout. */
export async function POST(request: Request) {
  const origin = siteOrigin(request);
  const form = await request.formData();
  const listingId = String(form.get("listingId") ?? "");
  const back = (msg: string) =>
    Response.redirect(`${origin}/listings/${UUID_RE.test(listingId) ? listingId : ""}?checkout_error=${encodeURIComponent(msg)}`, 303);

  if (!stripe || !supabase || !supabaseAdmin) return back("Payments aren't set up on this site yet.");
  if (!UUID_RE.test(listingId)) return Response.redirect(`${origin}/`, 303);

  const { data } = await supabase.from("listings").select(LISTING_COLUMNS).eq("id", listingId).maybeSingle();
  const listing = data as unknown as Listing | null;
  if (!listing) return Response.redirect(`${origin}/`, 303);
  if (listing.sold_at) return back("Sorry, this item has already been sold.");

  const amount = toCents(listing.price);
  if (amount < MIN_CHARGE_CENTS) return back("This item is too cheap to pay for online. Message the seller instead.");

  // The price and the seller's account come from our database, never from the browser.
  const seller = await getSellerByEmail(listing.seller_email);
  if (!seller?.charges_enabled) return back("This seller can't accept online payments yet.");

  const fee = platformFee(amount);
  let session;
  try {
    // Direct charge: created on the seller's connected account; the platform keeps an application fee.
    session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: amount,
              product_data: {
                name: listing.title,
                images: [listing.image_url],
                ...(listing.description ? { description: listing.description.slice(0, 300) } : {}),
              },
            },
          },
        ],
        payment_intent_data: { application_fee_amount: fee },
        metadata: { app: APP_TAG, listing_id: listing.id, application_fee: String(fee) },
        success_url: `${origin}/orders/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/listings/${listing.id}`,
      },
      { stripeAccount: seller.stripe_account_id },
    );
  } catch (err) {
    console.error("Stripe Checkout error", err);
    return back("Couldn't start checkout. Please try again.");
  }

  // Pending order; the webhook (or the success page) marks it paid.
  const { error } = await supabaseAdmin.from("orders").insert({
    listing_id: listing.id,
    stripe_account_id: seller.stripe_account_id,
    stripe_session_id: session.id,
    amount_total: amount,
    application_fee: fee,
    currency: "usd",
    status: "pending",
  });
  if (error) console.error("Couldn't record pending order", error.message);

  return Response.redirect(session.url!, 303);
}
