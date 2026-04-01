import { sendPasswordResetEmail } from "@/actions/auth";

type ForgotPasswordPageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordPageProps) {
  const params = await searchParams;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Forgot password</h1>
      <p className="mt-2 text-sm text-zinc-600">Send a password reset link to your inbox.</p>

      {params.error ? (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Could not send reset email. Please try again.
        </p>
      ) : null}

      {params.message === "check_email" ? (
        <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Reset email sent. Check your inbox.
        </p>
      ) : null}

      <form action={sendPasswordResetEmail} className="mt-6 space-y-4 rounded-xl border border-zinc-200 bg-white p-4">
        <label className="flex flex-col gap-1 text-sm text-zinc-700">
          Email
          <input
            required
            type="email"
            name="email"
            className="rounded-md border border-zinc-300 px-3 py-2.5 outline-none ring-orange-300 transition focus:border-orange-400 focus:ring-2"
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-md bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
        >
          Send reset email
        </button>
      </form>
    </>
  );
}
