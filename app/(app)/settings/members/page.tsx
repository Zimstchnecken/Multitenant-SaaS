import { redirect } from "next/navigation";

import { inviteMember, removeMember, updateMemberRole } from "@/actions/members";
import { createServerClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/utils/org";
import { hasPermission } from "@/lib/utils/roles";

type MembersSettingsPageProps = {
  searchParams: Promise<{ status?: string }>;
};

const statusMessages: Record<string, string> = {
  invite_sent: "Invite created successfully.",
  role_too_high: "You cannot invite a user to a role above your own role.",
  plan_limit_reached: "Your current plan member limit has been reached. Upgrade to add more members.",
  role_updated: "Member role updated.",
  member_removed: "Member removed.",
  cannot_edit_self: "You cannot change your own role.",
  member_not_found: "The selected member no longer exists.",
  forbidden_owner: "Only owners can modify owner memberships.",
  last_owner_blocked: "This action would remove the last owner and is not allowed.",
};

export default async function MembersSettingsPage({ searchParams }: MembersSettingsPageProps) {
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

  const canInvite = hasPermission(membership.role, "invite_members");
  const canManageMembers = hasPermission(membership.role, "remove_members");
  const canInviteOwner = membership.role === "owner";

  const { data: members, error: membersError } = await supabase
    .from("org_members")
    .select("id, user_id, role, joined_at")
    .eq("org_id", membership.organizations.id)
    .order("joined_at", { ascending: true });

  if (membersError) {
    throw membersError;
  }

  const { data: invites, error: invitesError } = await supabase
    .from("org_invites")
    .select("id, email, role, expires_at, accepted_at")
    .eq("org_id", membership.organizations.id)
    .is("accepted_at", null)
    .order("expires_at", { ascending: true });

  const pendingInvites = invitesError ? [] : (invites ?? []);
  const statusMessage = params.status ? statusMessages[params.status] : undefined;

  return (
    <section className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold text-zinc-900">Members</h1>
        <p className="mt-2 text-zinc-600">
          Manage workspace access for <span className="font-medium">{membership.organizations.name}</span>.
        </p>
      </header>

      {statusMessage ? (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          {statusMessage}
        </p>
      ) : null}

      {canInvite ? (
        <form action={inviteMember} className="space-y-4 rounded-xl border border-zinc-200 p-4">
          <h2 className="text-lg font-semibold text-zinc-900">Invite member</h2>
          <input name="orgId" type="hidden" value={membership.organizations.id} />

          <label className="flex flex-col gap-1 text-sm text-zinc-700">
            Email
            <input
              required
              name="email"
              type="email"
              className="rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-500"
              placeholder="teammate@company.com"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm text-zinc-700">
            Role
            <select
              name="role"
              className="rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-500"
              defaultValue="member"
            >
              <option value="viewer">Viewer</option>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
              {canInviteOwner ? <option value="owner">Owner</option> : null}
            </select>
          </label>

          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
          >
            Send invite
          </button>
        </form>
      ) : (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          Your role does not allow inviting members.
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-900">Pending invites</h2>

        {invitesError ? (
          <p className="text-sm text-zinc-600">
            Pending invites are visible only to admins and owners.
          </p>
        ) : pendingInvites.length === 0 ? (
          <p className="text-sm text-zinc-600">No pending invites.</p>
        ) : (
          <ul className="space-y-2">
            {pendingInvites.map((invite) => (
              <li key={invite.id} className="rounded-lg border border-zinc-200 p-3 text-sm text-zinc-700">
                <p>
                  <span className="font-medium text-zinc-900">{invite.email}</span> as {invite.role}
                </p>
                <p className="mt-1 text-xs text-zinc-500">Expires at {new Date(invite.expires_at).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-900">Current members</h2>
        {members.length === 0 ? (
          <p className="text-sm text-zinc-600">No members found.</p>
        ) : (
          <ul className="space-y-2">
            {members.map((memberRow) => (
              <li key={memberRow.id} className="rounded-lg border border-zinc-200 p-3 text-sm text-zinc-700">
                <p className="font-medium text-zinc-900">
                  {memberRow.role}
                  {memberRow.user_id === user.id ? " (you)" : ""}
                </p>
                <p className="mt-1 text-xs text-zinc-500">User: {memberRow.user_id}</p>

                {canManageMembers ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <form action={updateMemberRole} className="flex items-center gap-2">
                      <input name="orgId" type="hidden" value={membership.organizations.id} />
                      <input name="memberId" type="hidden" value={memberRow.id} />
                      <select
                        name="role"
                        defaultValue={memberRow.role}
                        disabled={memberRow.user_id === user.id}
                        className="rounded-md border border-zinc-300 px-2 py-1 text-xs outline-none focus:border-zinc-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <option value="viewer">Viewer</option>
                        <option value="member">Member</option>
                        <option value="admin">Admin</option>
                        {canInviteOwner ? <option value="owner">Owner</option> : null}
                      </select>
                      <button
                        type="submit"
                        disabled={memberRow.user_id === user.id}
                        className="rounded-md border border-zinc-300 px-2 py-1 text-xs font-medium text-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Update role
                      </button>
                    </form>

                    <form action={removeMember}>
                      <input name="orgId" type="hidden" value={membership.organizations.id} />
                      <input name="memberId" type="hidden" value={memberRow.id} />
                      <button
                        type="submit"
                        className="rounded-md border border-red-300 px-2 py-1 text-xs font-medium text-red-700"
                      >
                        Remove
                      </button>
                    </form>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
