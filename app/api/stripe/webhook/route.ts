import type Stripe from "stripe";
import { fulfillCheckout, syncSellerAccount } from "@/lib/payments";
import { stripe } from "@/lib/stripe";

/**
 * Stripe webhook (registered with connect: true, since direct charges happen on connected accounts).
 * The sandbox is shared with other apps, so unknown sessions/accounts are acknowledged and ignored.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return new Response("Webhook not configured", { status: 500 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    // The raw body is required for signature verification.
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch (err) {
    console.error("Webhook signature verification failed", err);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (event.account) await fulfillCheckout(session, event.account);
        break;
      }
      case "account.updated":
        await syncSellerAccount(event.data.object);
        break;
    }
  } catch (err) {
    // 500 makes Stripe retry later.
    console.error(`Webhook ${event.type} failed`, err);
    return new Response("Handler error", { status: 500 });
  }

  return Response.json({ received: true });
}
