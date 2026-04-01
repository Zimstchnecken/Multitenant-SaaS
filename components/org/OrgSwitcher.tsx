"use client";

import { switchOrganization } from "@/actions/org";
import { useOrg } from "@/components/org/OrgProvider";

export function OrgSwitcher() {
  const { org, organizations } = useOrg();

  if (organizations.length <= 1) {
    return null;
  }

  return (
    <form action={switchOrganization} className="mt-4">
      <input type="hidden" name="next" value="/dashboard" />
      <label className="text-xs font-medium uppercase tracking-wide text-zinc-500" htmlFor="org-switcher">
        Organization
      </label>
      <select
        id="org-switcher"
        name="orgId"
        defaultValue={org.id}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-2 py-2 text-sm text-zinc-900"
      >
        {organizations.map((membership) => (
          <option key={membership.organizations.id} value={membership.organizations.id}>
            {membership.organizations.name}
          </option>
        ))}
      </select>
    </form>
  );
}
