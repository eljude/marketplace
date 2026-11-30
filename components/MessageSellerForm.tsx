"use client";

import { useState } from "react";
import { EMAIL_RE } from "@/lib/format";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; emailed: boolean } | { kind: "error"; message: string };

const input =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-[15px] outline-none transition placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20";

export default function MessageSellerForm({ listingId }: { listingId: string }) {
  const [body, setBody] = useState("Hi, is this still available?");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return setStatus({ kind: "error", message: "Write a message first." });
    if (!EMAIL_RE.test(email.trim())) return setStatus({ kind: "error", message: "Enter a valid email so the seller can reply." });

    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, body: body.trim(), name: name.trim(), email: email.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Couldn't send your message.");
      setStatus({ kind: "sent", emailed: Boolean(json.emailed) });
    } catch (err) {
      setStatus({ kind: "error", message: err instanceof Error ? err.message : "Couldn't send your message." });
    }
  }

  if (status.kind === "sent") {
    return (
      <div className="rounded-xl bg-green-50 p-4 text-sm text-green-800" role="status">
        <p className="font-semibold">Message sent ✓</p>
        <p className="mt-1">
          {status.emailed ? "We emailed the seller. They can reply to you at " : "Your message was saved for the seller. They can reply to you at "}
          <strong>{email}</strong>.
        </p>
        <button
          type="button"
          onClick={() => {
            setBody("");
            setStatus({ kind: "idle" });
          }}
          className="mt-3 font-semibold text-green-900 underline"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="space-y-3">
      <h2 className="font-bold">Send seller a message</h2>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={1000}
        rows={4}
        required
        aria-label="Message"
        className={`${input} resize-none`}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Your name (optional)" aria-label="Your name" className={input} />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Your email"
          aria-label="Your email"
          autoComplete="email"
          className={input}
        />
      </div>
      {status.kind === "error" && (
        <p className="text-sm text-red-600" role="alert">
          {status.message}
        </p>
      )}
      <button
        type="submit"
        disabled={status.kind === "sending"}
        className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
      >
        {status.kind === "sending" ? "Sending…" : "Send"}
      </button>
    </form>
  );
}
