import { redirect } from "next/navigation";

import { updateOrganizationSettings } from "@/actions/org";
import { createServerClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/utils/org";

type OrgSettingsPageProps = {
  searchParams: Promise<{ status?: string }>;
};

const statusMessages: Record<string, string> = {
  updated: "Organization settings updated.",
  update_failed: "Failed to update organization settings.",
};

export default async function OrgSettingsPage({ searchParams }: OrgSettingsPageProps) {
  const params = await searchParams;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const membership = await getCurrentOrg(user.id);
  if (!membership) {
    redirect("/onboarding");
  }

  const { data: org, error } = await supabase
    .from("organizations")
    .select("id, name, slug, plan, created_at")
    .eq("id", membership.organizations.id)
    .single();

  if (error || !org) {
    throw new Error("Organization not found");
  }

  const canEdit = membership.role === "owner" || membership.role === "admin";
  const statusMessage = params.status ? statusMessages[params.status] : undefined;

  return (
    <section className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold text-zinc-900">Organization settings</h1>
        <p className="mt-2 text-zinc-600">Manage details for your active organization.</p>
      </header>

      {statusMessage ? (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          {statusMessage}
        </p>
      ) : null}

      <section className="rounded-xl border border-zinc-200 p-4">
        <h2 className="text-lg font-semibold text-zinc-900">Current organization</h2>
        <dl className="mt-3 grid gap-2 text-sm text-zinc-700">
          <div>
            <dt className="inline font-medium text-zinc-900">Name:</dt> <dd className="inline">{org.name}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-zinc-900">Slug:</dt> <dd className="inline">{org.slug}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-zinc-900">Plan:</dt> <dd className="inline">{org.plan}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-zinc-900">Created:</dt>{" "}
            <dd className="inline">{new Date(org.created_at).toLocaleString()}</dd>
          </div>
        </dl>
      </section>

      {canEdit ? (
        <form action={updateOrganizationSettings} className="space-y-4 rounded-xl border border-zinc-200 p-4">
          <h2 className="text-lg font-semibold text-zinc-900">Edit organization</h2>
          <input name="orgId" type="hidden" value={org.id} />

          <label className="flex flex-col gap-1 text-sm text-zinc-700">
            Organization name
            <input
              required
              minLength={2}
              maxLength={80}
              name="name"
              type="text"
              defaultValue={org.name}
              className="rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-500"
            />
          </label>

          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
          >
            Save changes
          </button>
        </form>
      ) : (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          Your role does not allow editing organization settings.
        </p>
      )}
    </section>
  );
}
