import { cookies } from "next/headers";

import { createServerClient } from "@/lib/supabase/server";
import { type OrgRole } from "@/lib/utils/roles";

type Organization = {
  id: string;
  name: string;
  slug: string;
  plan: string;
};

export type OrgMembership = {
  role: OrgRole;
  organizations: Organization;
};

function normalizeMembership(raw: unknown): OrgMembership | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const candidate = raw as {
    role?: OrgRole;
    organizations?: Organization | Organization[];
  };

  const organization = Array.isArray(candidate.organizations)
    ? candidate.organizations[0]
    : candidate.organizations;

  if (!candidate.role || !organization?.id) {
    return null;
  }

  return {
    role: candidate.role,
    organizations: organization,
  };
}

function normalizeMembershipList(raw: unknown): OrgMembership[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map((item) => normalizeMembership(item))
    .filter((item): item is OrgMembership => Boolean(item));
}

export async function getUserOrganizations(userId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("org_members")
    .select("role, organizations(*)")
    .eq("user_id", userId);

  return normalizeMembershipList(data);
}

export async function getCurrentOrg(userId: string) {
  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get("active_org")?.value;
  const organizations = await getUserOrganizations(userId);

  if (activeOrgId && organizations.length > 0) {
    const activeMembership = organizations.find(
      (membership) => membership.organizations.id === activeOrgId
    );
    if (activeMembership) {
      return activeMembership;
    }
  }

  return organizations[0] ?? null;
}

export async function setActiveOrg(orgId: string) {
  const cookieStore = await cookies();
  cookieStore.set("active_org", orgId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}
