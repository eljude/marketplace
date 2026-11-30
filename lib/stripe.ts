import Stripe from "stripe";

// Server-only. Sandbox keys live in .env.local / Vercel env vars, never in git.
export const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

/** Platform fee the marketplace keeps on every sale. */
export const PLATFORM_FEE_PERCENT = 10;

/** Stripe's minimum charge in USD. Cheaper (or free) listings can't use Buy Now. */
export const MIN_CHARGE_CENTS = 50;

/** Tags our Checkout Sessions so the shared sandbox's other apps' events can be told apart. */
export const APP_TAG = "eljude-marketplace";

export function toCents(price: number) {
  return Math.round(Number(price) * 100);
}

export function platformFee(amountCents: number) {
  return Math.round((amountCents * PLATFORM_FEE_PERCENT) / 100);
}

/** The site's public origin: NEXT_PUBLIC_SITE_URL if it's a real URL, else the request's own origin. */
export function siteOrigin(request: Request) {
  try {
    const url = new URL((process.env.NEXT_PUBLIC_SITE_URL ?? "").trim());
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
  } catch {
    // fall through
  }
  return new URL(request.url).origin;
}
