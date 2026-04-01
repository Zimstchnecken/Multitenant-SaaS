import Link from "next/link";

import { signUpWithPassword } from "@/actions/auth";

type SignupPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Create account</h1>
      <p className="mt-2 text-sm text-zinc-600">Create your account to start onboarding.</p>

      {params.error ? (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Signup failed. Please try another email.
        </p>
      ) : null}

      <form action={signUpWithPassword} className="mt-6 space-y-4 rounded-xl border border-zinc-200 bg-white p-4">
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
          Create account
        </button>
      </form>

      <p className="mt-4 text-sm text-zinc-600">
        Already have an account? <Link className="text-zinc-900 underline" href="/login">Log in</Link>
      </p>
    </>
  );
}
