import Link from "next/link";

import { signInWithPassword } from "@/actions/auth";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; message?: string; next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = params.next?.startsWith("/") ? params.next : "/dashboard";

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Log in</h1>
      <p className="mt-2 text-sm text-zinc-600">Use your workspace credentials to continue.</p>

      {params.error ? (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Invalid credentials. Please try again.
        </p>
      ) : null}

      {params.message === "check_email" ? (
        <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Check your email to confirm your account.
        </p>
      ) : null}

      <form action={signInWithPassword} className="mt-6 space-y-4 rounded-xl border border-zinc-200 bg-white p-4">
        <input name="next" type="hidden" value={next} />

        <label className="flex flex-col gap-1 text-sm text-zinc-700">
          Email
          <input
            required
            type="email"
            name="email"
            className="rounded-md border border-zinc-300 px-3 py-2.5 outline-none ring-orange-300 transition focus:border-orange-400 focus:ring-2"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-zinc-700">
          Password
          <input
            required
            minLength={8}
            type="password"
            name="password"
            className="rounded-md border border-zinc-300 px-3 py-2.5 outline-none ring-orange-300 transition focus:border-orange-400 focus:ring-2"
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-md bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
        >
          Log in
        </button>
      </form>

      <p className="mt-4 text-sm text-zinc-600">
        Forgot your password? <Link className="text-zinc-900 underline" href="/forgot-password">Reset it</Link>
      </p>

      <p className="mt-2 text-sm text-zinc-600">
        No account? <Link className="text-zinc-900 underline" href="/signup">Create one</Link>
      </p>
    </>
  );
}
