import { redirect } from "next/navigation";

import { createOrganizationFromOnboarding } from "@/actions/org";
import { createServerClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/utils/org";

type OnboardingPageProps = {
  searchParams?: Promise<{ error?: string }>;
};

function getOnboardingErrorMessage(errorCode?: string) {
  if (errorCode === "schema_missing") {
    return "Database schema is not initialized yet. Run the SQL migrations in your Supabase project, then try again.";
  }

  if (errorCode === "create_failed") {
    return "We could not create your organization right now. Please retry in a moment.";
  }

  return null;
}

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const params = (await searchParams) ?? {};
  const errorMessage = getOnboardingErrorMessage(params.error);
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const membership = await getCurrentOrg(user.id);
  if (membership) {
    redirect("/dashboard");
  }

  return (
    <main className="relative flex min-h-full flex-1 items-center justify-center overflow-hidden px-6 py-14">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#ffedd5_0%,transparent_35%),radial-gradient(circle_at_80%_20%,#dbeafe_0%,transparent_30%),radial-gradient(circle_at_80%_80%,#dcfce7_0%,transparent_30%)]" />

      <section className="relative w-full max-w-3xl rounded-3xl border border-zinc-200/80 bg-white/85 p-8 shadow-2xl backdrop-blur md:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">
          Welcome
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-900 md:text-4xl">
          Create your first organization
        </h1>
        <p className="mt-3 max-w-2xl text-zinc-600">
          This creates your tenant workspace and unlocks dashboard, projects, members, and billing.
        </p>

        {errorMessage ? (
          <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {errorMessage}
          </div>
        ) : null}

        <form
          action={createOrganizationFromOnboarding}
          className="mt-7 w-full max-w-xl space-y-4 rounded-2xl border border-zinc-200 bg-white p-5"
        >
          <label className="flex flex-col gap-1.5 text-sm font-medium text-zinc-700">
            Organization name
            <input
              required
              minLength={2}
              maxLength={80}
              type="text"
              name="name"
              placeholder="Acme Product Studio"
              className="rounded-lg border border-zinc-300 px-3 py-2.5 text-zinc-900 outline-none ring-orange-300 transition focus:border-orange-400 focus:ring-2"
            />
          </label>

          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            Create organization
          </button>
        </form>
      </section>
    </main>
  );
}
