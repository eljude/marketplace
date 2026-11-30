export default function SetupNotice() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-white p-6 text-sm shadow-sm">
      <h2 className="text-lg font-bold">Connect Supabase</h2>
      <p className="mt-2 text-gray-600">
        Set <code className="rounded bg-gray-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-gray-100 px-1">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{" "}
        <code className="rounded bg-gray-100 px-1">.env.local</code> (or in Vercel), then run{" "}
        <code className="rounded bg-gray-100 px-1">supabase/schema.sql</code> in the Supabase SQL Editor.
      </p>
    </div>
  );
}
