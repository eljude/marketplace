# Marketplace

A mini marketplace built with **Next.js 16 (React 19)**, **Supabase** (Postgres + Storage) and **Tailwind CSS 4**, deployed on **Vercel**. No login required.

## Features

- **Create listing** (`/sell`): upload a photo and enter a title, price, category, description and seller email, with optional name and location. A live preview shows the listing as you type. The photo goes to Supabase Storage and the row to `listings`.
- **Browse** (`/`): a responsive grid of all listings, with category tabs (a sidebar on desktop, scrollable chips on mobile).
- **Search** (bonus): keyword search over titles and descriptions, which also works inside a category.
- **Listing detail** (`/listings/[id]`): a large photo with full details, seller info and a **Message Seller** box.
- **Message seller**: saved to the `messages` table through `POST /api/messages`. Visitors can write messages but never read them.
- **Edit listing** (`/listings/[id]/edit`): no login, so each listing gets a secret edit key when it's created. The key stays in the seller's browser and in a private edit link; the database stores only its SHA-256 hash, and edits go through the `update_listing` function, which checks the key.
- **Stripe Connect payments**: sellers click **Connect with Stripe** (`/connect`), enter their listing email and finish Stripe-hosted onboarding; the connected account ID is saved in `sellers`. Listings from onboarded sellers show **Buy Now**, which opens Stripe Checkout as a direct charge on the seller's account with a 10% application fee. A Connect webhook (`/api/stripe/webhook`) records the order in `orders` and marks the listing **Sold**; the success page (`/orders/success`) also confirms with Stripe in case it arrives first.
- **Email the seller** (bonus): if `RESEND_API_KEY` is set, the seller gets an email whose reply-to is the buyer's address.

## Setup

1. Create a Supabase project. Open **SQL Editor**, then paste and run [`supabase/schema.sql`](supabase/schema.sql), then [`supabase/003_edit_listings.sql`](supabase/003_edit_listings.sql) and [`supabase/004_stripe_connect.sql`](supabase/004_stripe_connect.sql). They create the tables, RLS policies, the public `listing-images` bucket and the `update_listing` function.
2. Copy `.env.example` to `.env.local` and fill in the URL and publishable key from **Project Settings → API**.
3. Run `npm install`, then `npm run dev`, then open http://localhost:3000.

## Deploy to Vercel

Import the repo in Vercel, then add these environment variables:
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
- optionally `RESEND_API_KEY`, `RESEND_FROM` and `NEXT_PUBLIC_SITE_URL`

Then deploy, and register the webhook once with your production URL:

```bash
node --env-file=.env.local scripts/create-webhook.mjs https://your-app.vercel.app
```

It prints a `whsec_...` signing secret: add it as `STRIPE_WEBHOOK_SECRET` in `.env.local` and Vercel, then redeploy.

**Test payment:** card `4242 4242 4242 4242`, any future expiry, any CVC.

## Data model

| table | columns |
| --- | --- |
| `listings` | id, title, description, price, category, seller_email, seller_name, location, image_url, created_at, updated_at |
| `messages` | id, listing_id → listings, buyer_name, buyer_email, seller_email, message, created_at |
