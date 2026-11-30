import { EMAIL_RE, formatPrice } from "@/lib/format";
import { supabase } from "@/lib/supabase";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The configured site URL's origin, or null if it's missing or not a real http(s) URL. */
function siteOrigin(value: string | undefined) {
  try {
    const url = new URL((value ?? "").trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

function bad(error: string, status = 400) {
  return Response.json({ error }, { status });
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(request: Request) {
  if (!supabase) return bad("Supabase is not configured.", 500);

  let input: { listingId?: unknown; body?: unknown; name?: unknown; email?: unknown };
  try {
    input = await request.json();
  } catch {
    return bad("Invalid request.");
  }

  const listingId = String(input.listingId ?? "");
  const body = String(input.body ?? "").trim();
  const name = String(input.name ?? "").trim().slice(0, 60);
  const email = String(input.email ?? "").trim();

  if (!UUID_RE.test(listingId)) return bad("Unknown listing.");
  if (!body || body.length > 1000) return bad("Message must be 1–1000 characters.");
  if (!EMAIL_RE.test(email)) return bad("Enter a valid email address.");

  // The seller's address is looked up here, never taken from the browser.
  const { data: listing } = await supabase
    .from("listings")
    .select("id, title, price, seller_email, seller_name")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing) return bad("This listing no longer exists.", 404);

  const { error } = await supabase
    .from("messages")
    .insert({
      listing_id: listingId,
      message: body,
      buyer_name: name || null,
      buyer_email: email,
      seller_email: listing.seller_email,
    });
  if (error) return bad(`Couldn't save message: ${error.message}`, 500);

  // Bonus: email the seller when RESEND_API_KEY is set. A failed email never fails the request.
  let emailed = false;
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const origin = siteOrigin(process.env.NEXT_PUBLIC_SITE_URL) ?? new URL(request.url).origin;
    const link = `${origin}/listings/${listing.id}`;
    const from = name ? `${name} (${email})` : email;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "Marketplace <onboarding@resend.dev>",
          to: [listing.seller_email],
          reply_to: email,
          subject: `New message about "${listing.title}"`,
          text: `${from} sent you a message about "${listing.title}" (${formatPrice(listing.price)}):\n\n${body}\n\nReply to this email to answer them.\n\nView listing: ${link}`,
          html: `<p><strong>${escapeHtml(from)}</strong> sent you a message about <a href="${link}">${escapeHtml(listing.title)}</a> (${formatPrice(listing.price)}):</p><blockquote style="border-left:3px solid #2563eb;margin:0;padding:8px 12px;white-space:pre-line">${escapeHtml(body)}</blockquote><p>Reply to this email to answer them.</p>`,
        }),
      });
      emailed = res.ok;
      if (!res.ok) console.error("Resend error", res.status, await res.text());
    } catch (err) {
      console.error("Resend request failed", err);
    }
  }

  return Response.json({ ok: true, emailed });
}
