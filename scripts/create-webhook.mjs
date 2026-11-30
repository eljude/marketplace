// Registers this app's webhook endpoint in the Stripe sandbox (run once after deploying).
// Usage: node --env-file=.env.local scripts/create-webhook.mjs https://YOUR-APP.vercel.app
import Stripe from "stripe";

const site = (process.argv[2] ?? process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");
if (!/^https:\/\//.test(site)) {
  console.error("Pass your production URL: node --env-file=.env.local scripts/create-webhook.mjs https://your-app.vercel.app");
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const endpoint = await stripe.webhookEndpoints.create({
  url: `${site}/api/stripe/webhook`,
  connect: true, // direct charges happen on connected accounts, so their events need a Connect endpoint
  enabled_events: ["checkout.session.completed", "account.updated"],
});

console.log("Webhook endpoint:", endpoint.id, endpoint.url);
console.log("Signing secret:", endpoint.secret);
