import Link from "next/link";

export default function Home() {
  return (
    <main className="relative isolate flex min-h-full flex-1 items-center justify-center overflow-hidden px-6 py-16">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,#fed7aa_0%,transparent_30%),radial-gradient(circle_at_80%_0%,#bfdbfe_0%,transparent_35%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%)]" />
      <div className="absolute -left-16 top-20 -z-10 h-56 w-56 rounded-full bg-amber-200/40 blur-3xl" />
      <div className="absolute -right-10 bottom-20 -z-10 h-64 w-64 rounded-full bg-sky-200/40 blur-3xl" />

      <section className="w-full max-w-5xl rounded-3xl border border-zinc-200 bg-white/90 p-8 shadow-2xl backdrop-blur md:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-zinc-500">
          Multi-Tenant SaaS
        </p>

        <div className="mt-3">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-zinc-900 md:text-5xl">
            Secure workspaces for teams that ship fast.
          </h1>
          <p className="mt-4 max-w-2xl text-zinc-600 border-l-2 border-orange-500/30 pl-4">
            Built-in multi-org isolation, role-based access, invite workflows,
            billing, and quotas. Your platform is ready for real customers.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
            href="/signup"
          >
            Get started
          </Link>
          <Link
            className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 transition hover:border-zinc-400"
            href="/login"
          >
            Login
          </Link>
          <Link
            className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 transition hover:border-zinc-400"
            href="/dashboard"
          >
            Open dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
