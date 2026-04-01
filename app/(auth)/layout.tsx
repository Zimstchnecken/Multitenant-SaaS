import Link from "next/link";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="relative flex min-h-full flex-1 items-center justify-center overflow-hidden px-6 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_10%,#fde68a_0%,transparent_30%),radial-gradient(circle_at_80%_0%,#bfdbfe_0%,transparent_35%),linear-gradient(180deg,#fff7ed_0%,#fff 45%)]" />
      <div className="pointer-events-none absolute left-6 top-6 h-32 w-32 rounded-full bg-orange-200/40 blur-2xl" />
      <div className="pointer-events-none absolute bottom-6 right-6 h-40 w-40 rounded-full bg-sky-200/40 blur-2xl" />

      <section className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white/90 p-6 shadow-xl backdrop-blur md:p-7">
        <Link href="/" className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
          Multi-Tenant SaaS
        </Link>
        <div className="mt-4">{children}</div>
      </section>
    </main>
  );
}