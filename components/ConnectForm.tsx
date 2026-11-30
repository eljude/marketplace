"use client";

import Link from "next/link";
import { useState } from "react";
import { EMAIL_RE } from "@/lib/format";

export default function ConnectForm({ initialEmail = "" }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [state, setState] = useState<"idle" | "loading" | "connected">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    setError(null);
    setState("loading");
    try {
      const res = await fetch("/api/stripe/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Couldn't connect to Stripe.");
      if (json.status === "connected") return setState("connected");
      window.location.href = json.url; // Stripe-hosted onboarding
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't connect to Stripe.");
      setState("idle");
    }
  }

  if (state === "connected") {
    return (
      <div className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-800" role="status">
        <p className="font-semibold">This email is already connected to Stripe ✓</p>
        <p className="mt-1">Listings with {email.trim()} already show Buy Now.</p>
        <Link href="/" className="mt-3 inline-block font-semibold underline">
          Back to listings
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-3">
      <label className="block">
        <span className="text-sm font-semibold text-gray-700">Seller email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-[15px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </label>
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={state === "loading"}
        className="w-full rounded-lg bg-[#635bff] py-2.5 font-semibold text-white transition hover:bg-[#5249e0] disabled:opacity-60"
      >
        {state === "loading" ? "Opening Stripe…" : "Connect with Stripe"}
      </button>
    </form>
  );
}
