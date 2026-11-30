"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { captureEditKeyFromUrl, getEditKey, hashEditKey, newEditKey, rememberEditKey, subscribeEditKeys } from "@/lib/editKeys";
import { EMAIL_RE, formatPrice, timeAgo } from "@/lib/format";
import { IMAGE_BUCKET, MAX_IMAGE_BYTES, supabase, type Listing } from "@/lib/supabase";

const ACCEPTED = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const field =
  "peer w-full rounded-lg border border-gray-300 bg-white px-3 pt-5 pb-1.5 text-[15px] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";
const floatLabel =
  "pointer-events-none absolute top-1.5 left-3 text-xs text-gray-500 transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-[15px] peer-focus:top-1.5 peer-focus:text-xs peer-focus:text-brand";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="relative block">
      {children}
      <span className={floatLabel}>{label}</span>
    </label>
  );
}

/** Creates a new listing, or edits `listing` when it's given (needs that listing's edit key). */
export default function CreateListingForm({ initialCategory = "", listing }: { initialCategory?: string; listing?: Listing }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const editing = Boolean(listing);

  const [file, setFile] = useState<File | null>(null);
  // In edit mode the preview starts as the listing's current photo (a URL, not a blob).
  const [preview, setPreview] = useState<string | null>(listing?.image_url ?? null);
  const [dragging, setDragging] = useState(false);
  const [title, setTitle] = useState(listing?.title ?? "");
  const [price, setPrice] = useState(listing ? String(Number(listing.price)) : "");
  const [category, setCategory] = useState(listing?.category ?? initialCategory);
  const [description, setDescription] = useState(listing?.description ?? "");
  const [email, setEmail] = useState(listing?.seller_email ?? "");
  const [name, setName] = useState(listing?.seller_name ?? "");
  const [location, setLocation] = useState(listing?.location ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [hasDraft, setHasDraft] = useState(false);

  // Edit mode: pick up a key from a private edit link (#key=…), else the one saved in this browser.
  useEffect(() => {
    if (listing) captureEditKeyFromUrl(listing.id);
  }, [listing]);
  const editKey = useSyncExternalStore(
    subscribeEditKeys,
    () => (listing ? getEditKey(listing.id) : null),
    () => null,
  );

  // Restore a saved draft when the page opens (new listings only).
  useEffect(() => {
    if (editing) return;
    let cancelled = false;
    loadDraft().then((d) => {
      if (cancelled || !d) return;
      const f = d.fields;
      setTitle(f.title);
      setPrice(f.price);
      // The category the user came from wins over the one saved in the draft.
      setCategory(initialCategory || f.category);
      setDescription(f.description);
      setEmail(f.email);
      setName(f.name);
      setLocation(f.location);
      if (d.file) {
        setFile(d.file);
        setPreview(URL.createObjectURL(d.file));
      }
      setHasDraft(true);
      setDraftNote(`Draft restored from ${new Date(d.savedAt).toLocaleString()}`);
    });
    return () => {
      cancelled = true;
    };
  }, [initialCategory, editing]);

  async function onSaveDraft() {
    try {
      await saveDraft({
        fields: { title, price, category, description, email, name, location },
        file,
        savedAt: Date.now(),
      });
      setHasDraft(true);
      setDraftNote("Draft saved on this device ✓");
    } catch {
      setDraftNote("Couldn't save the draft in this browser.");
    }
  }

  async function onDiscardDraft() {
    await clearDraft();
    setHasDraft(false);
    setDraftNote(null);
    setTitle("");
    setPrice("");
    setCategory(initialCategory);
    setDescription("");
    setEmail("");
    setName("");
    setLocation("");
    setPhoto(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function setPhoto(f: File | null) {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
    setFile(f);
  }

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (!ACCEPTED.includes(f.type)) return setError("Photo must be a JPG, PNG, GIF or WebP image.");
    if (f.size > MAX_IMAGE_BYTES) return setError("Photo must be 5 MB or smaller.");
    setError(null);
    setPhoto(f);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const priceNum = Number(price);

    // In edit mode the current photo counts until it's replaced or removed.
    const keepsPhoto = editing && preview === listing?.image_url;
    if (!file && !keepsPhoto) return setError("Add a photo of your item.");
    if (!title.trim()) return setError("Add a title.");
    if (price === "" || !Number.isFinite(priceNum) || priceNum < 0) return setError("Enter a valid price (0 for free).");
    if (!getCategory(category)) return setError("Choose a category.");
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email so buyers can reach you.");
    if (editing && !editKey) return setError("Open this page from your private edit link to save changes.");

    setSubmitting(true);
    setError(null);
    try {
      let imageUrl = listing?.image_url ?? "";
      if (file) {
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = `${crypto.randomUUID()}.${ext || "jpg"}`;
        const { error: upErr } = await supabase.storage
          .from(IMAGE_BUCKET)
          .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
        if (upErr) throw new Error(`Photo upload failed: ${upErr.message}`);
        imageUrl = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
      }

      const fields = {
        title: title.trim(),
        price: Math.round(priceNum * 100) / 100,
        category,
        description: description.trim(),
        seller_email: email.trim(),
        seller_name: name.trim() || null,
        location: location.trim() || null,
        image_url: imageUrl,
      };

      if (listing) {
        const { error: rpcErr } = await supabase.rpc("update_listing", {
          p_id: listing.id,
          p_key: editKey,
          p_title: fields.title,
          p_description: fields.description,
          p_price: fields.price,
          p_category: fields.category,
          p_seller_email: fields.seller_email,
          p_seller_name: fields.seller_name ?? "",
          p_location: fields.location ?? "",
          p_image_url: fields.image_url,
        });
        if (rpcErr) throw new Error(`Couldn't save changes: ${rpcErr.message}`);
        router.push(`/listings/${listing.id}`);
        router.refresh();
        return;
      }

      // New listing: only the hash of its secret edit key is stored; the key stays in this browser.
      const key = newEditKey();
      const { data, error: insErr } = await supabase
        .from("listings")
        .insert({ ...fields, edit_token_hash: await hashEditKey(key) })
        .select("id")
        .single();
      if (insErr) throw new Error(`Couldn't save listing: ${insErr.message}`);

      rememberEditKey(data.id, key);
      await clearDraft();

      router.push(`/listings/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  const cat = getCategory(category);
  const priceNum = Number(price);

  return (
    <div className="mx-auto max-w-[1600px] lg:grid lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[400px_1fr]">
      {/* Form */}
      <form onSubmit={submit} noValidate className="flex flex-col bg-white lg:overflow-y-auto lg:border-r lg:border-black/5">
        <div className="border-b border-black/5 p-4">
          <Link
            href={listing ? `/listings/${listing.id}` : "/"}
            className="-ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M15 18l-6-6 6-6" />
            </svg>
            {listing ? "Back to listing" : "Back to Marketplace"}
          </Link>
          <h1 className="mt-1 text-2xl font-bold">{editing ? "Edit listing" : "Item for sale"}</h1>
          {editing && !editKey && (
            <p className="mt-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900" role="alert">
              This browser doesn&apos;t have the edit key for this listing. Open your <strong>private edit link</strong> to make changes.
            </p>
          )}
          {draftNote && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-gray-500" role="status">
              {draftNote}
              {hasDraft && (
                <button type="button" onClick={onDiscardDraft} className="font-semibold text-red-600 hover:underline">
                  Discard draft
                </button>
              )}
            </p>
          )}
        </div>

        <div className="flex-1 space-y-3 p-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              pickFile(e.dataTransfer.files[0]);
            }}
          >
            <input ref={fileInput} type="file" accept={ACCEPTED.join(",")} className="sr-only" id="photo" onChange={(e) => pickFile(e.target.files?.[0])} />
            {preview ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-gray-300 bg-gray-100">
                <Image src={preview} alt="Selected photo" fill unoptimized className="object-cover" />
                <div className="absolute right-2 bottom-2 flex gap-2">
                  <button type="button" onClick={() => fileInput.current?.click()} className="rounded-lg bg-white/95 px-3 py-1.5 text-sm font-semibold shadow hover:bg-white">
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoto(null);
                      if (fileInput.current) fileInput.current.value = "";
                    }}
                    className="rounded-lg bg-white/95 px-3 py-1.5 text-sm font-semibold shadow hover:bg-white"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="photo"
                className={`flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition ${
                  dragging ? "border-brand bg-brand/5" : "border-gray-300 bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <span className="grid size-11 place-items-center rounded-full bg-gray-200">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <circle cx="9" cy="10" r="1.6" />
                    <path d="m21 16-5-5-9 8" />
                  </svg>
                </span>
                <span className="font-semibold">Add photo</span>
                <span className="text-xs text-gray-500">or drag and drop · JPG, PNG, WebP · max 5 MB</span>
              </label>
            )}
          </div>

          <Field label="Title">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder=" " required className={field} />
          </Field>
          <Field label="Price (USD)">
            <input type="number" inputMode="decimal" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder=" " required className={field} />
          </Field>
          <label className="relative block">
            <select value={category} onChange={(e) => setCategory(e.target.value)} required className={`${field} appearance-none ${category ? "" : "text-transparent"}`}>
              <option value="" disabled hidden />
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug} className="text-gray-900">
                  {c.label}
                </option>
              ))}
            </select>
            <span className={`pointer-events-none absolute left-3 text-gray-500 transition-all ${category ? "top-1.5 text-xs" : "top-3.5 text-[15px]"}`}>Category</span>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-gray-500" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </label>
          {/* Border lives on the wrapper so scrolled text is clipped below the label instead of running under it. */}
          <label className="relative block rounded-lg border border-gray-300 bg-white pt-5 transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
              rows={4}
              placeholder=" "
              className="peer block w-full resize-none bg-transparent px-3 pb-1.5 text-[15px] outline-none"
            />
            <span className={floatLabel}>Description</span>
          </label>

          <p className="pt-2 text-sm font-semibold text-gray-700">Seller details</p>
          <Field label="Email (buyers will contact you here)">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder=" " required autoComplete="email" className={field} />
          </Field>
          <Field label="Your name (optional)">
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder=" " autoComplete="name" className={field} />
          </Field>
          <Field label="Location (optional)">
            <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={80} placeholder=" " className={field} />
          </Field>
        </div>

        <div className="sticky bottom-0 space-y-2 border-t border-black/5 bg-white p-4">
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            {editing ? (
              <Link
                href={`/listings/${listing!.id}`}
                className="flex-1 rounded-lg bg-gray-100 py-2.5 text-center font-semibold text-gray-900 transition hover:bg-gray-200"
              >
                Cancel
              </Link>
            ) : (
              <button
                type="button"
                onClick={onSaveDraft}
                disabled={submitting}
                className="flex-1 rounded-lg bg-gray-100 py-2.5 font-semibold text-gray-900 transition hover:bg-gray-200 disabled:opacity-60"
              >
                Save draft
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || (editing && !editKey)}
              className="flex-[2] rounded-lg bg-brand py-2.5 font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {editing ? (submitting ? "Saving…" : "Save changes") : submitting ? "Publishing…" : "Publish"}
            </button>
          </div>
        </div>
      </form>

      {/* Live preview */}
      <section className="hidden p-6 lg:flex lg:flex-col" aria-label="Preview">
        <div className="flex min-h-0 flex-1 flex-col rounded-2xl bg-white shadow-sm">
          <p className="border-b border-black/5 px-5 py-3 font-semibold">Preview</p>
          <div className="grid min-h-0 flex-1 grid-cols-[1fr_320px]">
            <div className="relative m-4 overflow-hidden rounded-xl bg-gray-100">
              {preview ? (
                <Image src={preview} alt="" fill unoptimized className="object-contain" />
              ) : (
                <div className="absolute inset-0 grid place-items-center px-8 text-center text-gray-400">
                  <div>
                    <p className="text-lg font-semibold">Your listing preview</p>
                    <p className="mt-1 text-sm">As you create your listing, you can preview how it will appear to others on Marketplace.</p>
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-4 overflow-y-auto p-5 pl-1">
              <div>
                <p className={`text-2xl leading-tight font-bold break-words ${title ? "" : "text-gray-400"}`}>{title || "Title"}</p>
                <p className={`mt-1 text-lg font-semibold ${price !== "" ? "" : "text-gray-400"}`}>
                  {price !== "" && Number.isFinite(priceNum) ? formatPrice(priceNum) : "Price"}
                </p>
                <p className="mt-1 text-sm text-gray-500">{listing ? `Listed ${timeAgo(listing.created_at)}` : "Listed just now"}{location ? ` in ${location}` : ""}</p>
                {cat && (
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-sm font-medium">
                    {cat.icon} {cat.label}
                  </span>
                )}
              </div>
              <div className="border-t border-black/5 pt-3">
                <p className="font-bold">Details</p>
                <p className={`mt-1 text-sm whitespace-pre-line break-words ${description ? "text-gray-800" : "text-gray-400"}`}>
                  {description || "Description will appear here."}
                </p>
              </div>
              <div className="border-t border-black/5 pt-3">
                <p className="font-bold">Seller information</p>
                <p className="mt-1 text-sm">{name || (email ? email.split("@")[0] : <span className="text-gray-400">Your name</span>)}</p>
                {email && <p className="text-sm text-brand">{email}</p>}
              </div>
              <button type="button" disabled className="w-full rounded-lg bg-brand/40 py-2 text-sm font-semibold text-white">
                Message
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
