import type { Metadata } from "next";
import ConnectForm from "@/components/ConnectForm";
import { PLATFORM_FEE_PERCENT } from "@/lib/stripe";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connect with Stripe" };

export default async function ConnectPage({ searchParams }: PageProps<"/connect">) {
  const sp = await searchParams;
  const email = typeof sp.email === "string" ? sp.email : "";
  const expired = sp.expired === "1";

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-[#635bff] text-xl font-bold text-white" aria-hidden>
            S
          </span>
          <div>
            <h1 className="text-xl font-bold">Get paid with Stripe</h1>
            <p className="text-sm text-gray-500">Turn on Buy Now for your listings</p>
          </div>
        </div>

        <ol className="mt-5 space-y-2 text-sm text-gray-700">
          <li>1. Enter the email you used on your listings.</li>
          <li>2. Finish Stripe&apos;s secure onboarding (test mode: use test data).</li>
          <li>
            3. Every listing with that email gets a <strong>Buy Now</strong> button. You receive each payment minus a{" "}
            {PLATFORM_FEE_PERCENT}% marketplace fee.
          </li>
        </ol>

        {expired && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
            Your onboarding link expired. Click below to continue where you left off.
          </p>
        )}

        <ConnectForm initialEmail={email} />
      </div>
    </main>
  );
}
