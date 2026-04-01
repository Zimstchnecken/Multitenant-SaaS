import "server-only";

import { createServerClient } from "@/lib/supabase/server";
import { type OrgRole } from "@/lib/utils/roles";

export async function requireRole(orgId: string, allowed: OrgRole[]) {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("Unauthorized");
  }

  const { data, error } = await supabase
    .from("org_members")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data?.role || !allowed.includes(data.role as OrgRole)) {
    throw new Error("Forbidden");
  }

  return { user, role: data.role as OrgRole };
}
