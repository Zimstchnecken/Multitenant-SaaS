"use server";

import { addDays } from "date-fns";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createAdminClient } from "@/lib/supabase/admin";
import { createServerClient } from "@/lib/supabase/server";
import { hashInviteToken, signInviteToken, verifyInviteToken } from "@/lib/utils/invites";
import { setActiveOrg } from "@/lib/utils/org";
import { canAddMember } from "@/lib/utils/plan";
import { type OrgRole } from "@/lib/utils/roles";
import { requireRole } from "@/lib/utils/roles.server";
import {
  inviteMemberFormSchema,
  inviteTokenSchema,
  removeMemberSchema,
  updateMemberRoleSchema,
} from "@/lib/utils/schemas";

const ROLE_ORDER: Record<OrgRole, number> = {
  viewer: 0,
  member: 1,
  admin: 2,
  owner: 3,
};

function inviteErrorPath(token: string, error: string) {
  return `/invite/${encodeURIComponent(token)}?error=${encodeURIComponent(error)}`;
}

function inviteMembersPath(orgId: string, status: string) {
  return `/settings/members?orgId=${encodeURIComponent(orgId)}&status=${encodeURIComponent(status)}`;
}

async function getOwnerCount(admin: ReturnType<typeof createAdminClient>, orgId: string) {
  const { count, error } = await admin
    .from("org_members")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId)
    .eq("role", "owner");

  if (error) {
    throw error;
  }

  return count ?? 0;
}

async function orgHasMemberCapacity(admin: ReturnType<typeof createAdminClient>, orgId: string) {
  const { data: org, error: orgError } = await admin
    .from("organizations")
    .select("plan")
    .eq("id", orgId)
    .maybeSingle();

  if (orgError || !org) {
    throw orgError ?? new Error("Organization not found");
  }

  const { count, error: countError } = await admin
    .from("org_members")
    .select("id", { count: "exact", head: true })
    .eq("org_id", orgId);

  if (countError) {
    throw countError;
  }

  const plan = org.plan === "pro" || org.plan === "team" || org.plan === "free" ? org.plan : "free";
  return canAddMember(plan, count ?? 0);
}

export async function inviteMember(formData: FormData) {
  const parsed = inviteMemberFormSchema.parse({
    orgId: formData.get("orgId"),
    email: formData.get("email"),
    role: formData.get("role"),
  });

  const normalizedEmail = parsed.email.toLowerCase();
  const { role: inviterRole } = await requireRole(parsed.orgId, ["owner", "admin"]);

  if (ROLE_ORDER[parsed.role] > ROLE_ORDER[inviterRole]) {
    redirect(inviteMembersPath(parsed.orgId, "role_too_high"));
  }

  const admin = createAdminClient();
  const hasCapacity = await orgHasMemberCapacity(admin, parsed.orgId);
  if (!hasCapacity) {
    redirect(inviteMembersPath(parsed.orgId, "plan_limit_reached"));
  }

  const token = await signInviteToken({
    orgId: parsed.orgId,
    email: normalizedEmail,
    role: parsed.role,
  });
  const tokenHash = hashInviteToken(token);
  const supabase = await createServerClient();
  const expiresAt = addDays(new Date(), 7).toISOString();

  const { data: existingInvite, error: existingInviteError } = await supabase
    .from("org_invites")
    .select("id")
    .eq("org_id", parsed.orgId)
    .eq("email", normalizedEmail)
    .is("accepted_at", null)
    .order("expires_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingInviteError) {
    throw existingInviteError;
  }

  if (existingInvite?.id) {
    const { error: updateError } = await supabase
      .from("org_invites")
      .update({
        role: parsed.role,
        token_hash: tokenHash,
        expires_at: expiresAt,
      })
      .eq("id", existingInvite.id);

    if (updateError) {
      throw updateError;
    }
  } else {
    const { error } = await supabase.from("org_invites").insert({
      email: normalizedEmail,
      org_id: parsed.orgId,
      role: parsed.role,
      token_hash: tokenHash,
      expires_at: expiresAt,
    });

    if (error) {
      throw error;
    }
  }

  revalidatePath("/settings/members");
  redirect(inviteMembersPath(parsed.orgId, "invite_sent"));
}

export async function acceptInvite(formData: FormData) {
  const parsed = inviteTokenSchema.parse({
    token: formData.get("token"),
  });

  let verified: Awaited<ReturnType<typeof verifyInviteToken>>;
  try {
    verified = await verifyInviteToken(parsed.token);
  } catch {
    redirect(inviteErrorPath(parsed.token, "invalid_token"));
  }

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const next = `/invite/${encodeURIComponent(parsed.token)}`;
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  if (!user.email || user.email.toLowerCase() !== verified.email.toLowerCase()) {
    redirect(inviteErrorPath(parsed.token, "email_mismatch"));
  }

  const tokenHash = hashInviteToken(parsed.token);
  const admin = createAdminClient();

  const { data: invite, error: inviteError } = await admin
    .from("org_invites")
    .select("id, org_id, email, role, expires_at, accepted_at")
    .eq("org_id", verified.orgId)
    .eq("email", verified.email.toLowerCase())
    .eq("role", verified.role)
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (inviteError || !invite) {
    redirect(inviteErrorPath(parsed.token, "invite_not_found"));
  }

  if (invite.accepted_at) {
    redirect(inviteErrorPath(parsed.token, "already_used"));
  }

  if (new Date(invite.expires_at).getTime() < Date.now()) {
    redirect(inviteErrorPath(parsed.token, "expired"));
  }

  const { data: existingMembership, error: memberLookupError } = await admin
    .from("org_members")
    .select("id")
    .eq("org_id", invite.org_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (memberLookupError) {
    throw memberLookupError;
  }

  if (!existingMembership?.id) {
    const hasCapacity = await orgHasMemberCapacity(admin, invite.org_id);
    if (!hasCapacity) {
      redirect(inviteErrorPath(parsed.token, "plan_limit_reached"));
    }

    const { error: memberInsertError } = await admin.from("org_members").insert({
      org_id: invite.org_id,
      user_id: user.id,
      role: invite.role,
      joined_at: new Date().toISOString(),
    });

    if (memberInsertError) {
      throw memberInsertError;
    }
  }

  const { data: consumedInvite, error: consumeError } = await admin
    .from("org_invites")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id)
    .is("accepted_at", null)
    .select("id")
    .maybeSingle();

  if (consumeError || !consumedInvite) {
    redirect(inviteErrorPath(parsed.token, "already_used"));
  }

  await setActiveOrg(invite.org_id);
  revalidatePath("/dashboard");
  revalidatePath("/settings/members");
  redirect("/dashboard?invited=1");
}

export async function updateMemberRole(formData: FormData) {
  const parsed = updateMemberRoleSchema.parse({
    orgId: formData.get("orgId"),
    memberId: formData.get("memberId"),
    role: formData.get("role"),
  });

  const { user, role: actorRole } = await requireRole(parsed.orgId, ["owner", "admin"]);
  const admin = createAdminClient();

  const { data: targetMember, error: memberError } = await admin
    .from("org_members")
    .select("id, user_id, role")
    .eq("id", parsed.memberId)
    .eq("org_id", parsed.orgId)
    .maybeSingle();

  if (memberError) {
    throw memberError;
  }

  if (!targetMember) {
    redirect(inviteMembersPath(parsed.orgId, "member_not_found"));
  }

  if (targetMember.user_id === user.id) {
    redirect(inviteMembersPath(parsed.orgId, "cannot_edit_self"));
  }

  if (ROLE_ORDER[parsed.role] > ROLE_ORDER[actorRole]) {
    redirect(inviteMembersPath(parsed.orgId, "role_too_high"));
  }

  if (actorRole !== "owner" && (targetMember.role === "owner" || parsed.role === "owner")) {
    redirect(inviteMembersPath(parsed.orgId, "forbidden_owner"));
  }

  if (targetMember.role === "owner" && parsed.role !== "owner") {
    const ownerCount = await getOwnerCount(admin, parsed.orgId);
    if (ownerCount <= 1) {
      redirect(inviteMembersPath(parsed.orgId, "last_owner_blocked"));
    }
  }

  const { error: updateError } = await admin
    .from("org_members")
    .update({ role: parsed.role })
    .eq("id", targetMember.id)
    .eq("org_id", parsed.orgId);

  if (updateError) {
    throw updateError;
  }

  revalidatePath("/settings/members");
  redirect(inviteMembersPath(parsed.orgId, "role_updated"));
}

export async function removeMember(formData: FormData) {
  const parsed = removeMemberSchema.parse({
    orgId: formData.get("orgId"),
    memberId: formData.get("memberId"),
  });

  const { user, role: actorRole } = await requireRole(parsed.orgId, ["owner", "admin"]);
  const admin = createAdminClient();

  const { data: targetMember, error: memberError } = await admin
    .from("org_members")
    .select("id, user_id, role")
    .eq("id", parsed.memberId)
    .eq("org_id", parsed.orgId)
    .maybeSingle();

  if (memberError) {
    throw memberError;
  }

  if (!targetMember) {
    redirect(inviteMembersPath(parsed.orgId, "member_not_found"));
  }

  if (actorRole !== "owner" && targetMember.role === "owner") {
    redirect(inviteMembersPath(parsed.orgId, "forbidden_owner"));
  }

  if (targetMember.role === "owner") {
    const ownerCount = await getOwnerCount(admin, parsed.orgId);
    if (ownerCount <= 1) {
      redirect(inviteMembersPath(parsed.orgId, "last_owner_blocked"));
    }
  }

  const { error: deleteError } = await admin
    .from("org_members")
    .delete()
    .eq("id", targetMember.id)
    .eq("org_id", parsed.orgId);

  if (deleteError) {
    throw deleteError;
  }

  if (targetMember.user_id === user.id) {
    revalidatePath("/dashboard");
    redirect("/onboarding");
  }

  revalidatePath("/settings/members");
  redirect(inviteMembersPath(parsed.orgId, "member_removed"));
}
