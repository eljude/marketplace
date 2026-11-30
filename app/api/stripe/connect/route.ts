import { EMAIL_RE } from "@/lib/format";
import { siteOrigin, stripe } from "@/lib/stripe";
import { getSellerByEmail, supabaseAdmin } from "@/lib/supabaseAdmin";

function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}

/** "Connect with Stripe": creates (or reuses) the seller's connected account and returns a hosted onboarding link. */
export async function POST(request: Request) {
  if (!stripe || !supabaseAdmin) return fail("Payments aren't set up on this site yet.", 503);

  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.");
  }
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return fail("Enter a valid email address.");

  let seller = await getSellerByEmail(email);

  // Once a seller is fully connected, don't hand out new onboarding links for their account:
  // without logins, that would let anyone who types the email change the seller's payout details.
  if (seller?.charges_enabled) return Response.json({ status: "connected" });

  if (!seller) {
    const account = await stripe.accounts.create({
      email,
      // Express-style account: Stripe-hosted onboarding, platform-managed fees (works with direct charges).
      controller: {
        stripe_dashboard: { type: "express" },
        fees: { payer: "application" },
        losses: { payments: "application" },
      },
      capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      business_profile: { product_description: "Items sold on Marketplace" },
      metadata: { app: "eljude-marketplace", seller_email: email },
    });
    const { error } = await supabaseAdmin.from("sellers").insert({ email, stripe_account_id: account.id });
    if (error) return fail(`Couldn't save seller: ${error.message}`, 500);
    seller = { email, stripe_account_id: account.id, charges_enabled: false, details_submitted: false };
  }

  const origin = siteOrigin(request);
  const qs = `email=${encodeURIComponent(email)}`;
  const link = await stripe.accountLinks.create({
    account: seller.stripe_account_id,
    type: "account_onboarding",
    refresh_url: `${origin}/connect?${qs}&expired=1`,
    return_url: `${origin}/connect/return?${qs}`,
  });
  return Response.json({ url: link.url });
}
