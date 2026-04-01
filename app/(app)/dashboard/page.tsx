"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { GatedAction } from "@/components/org/GatedAction";
import { useOrg } from "@/components/org/OrgProvider";

export default function DashboardPage() {
  const { org, role, organizations } = useOrg();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const invited = searchParams.get("invited");

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900">Dashboard</h1>

      {error === "billing_owner_only" ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Billing settings are available to organization owners only.
        </p>
      ) : null}

      {invited === "1" ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Invite accepted. Your organization access is now active.
        </p>
      ) : null}

      <p className="mt-2 text-zinc-600">
        Active org: <span className="font-medium text-zinc-900">{org.name}</span>
      </p>

      <p className="text-zinc-600">
        Role: <span className="font-medium text-zinc-900">{role}</span> · Organizations: {organizations.length}
      </p>

      <GatedAction
        permission="invite_members"
        fallback={<p className="text-sm text-zinc-500">Invite controls are hidden for your role.</p>}
      >
        <Link
          href="/settings/members"
          className="inline-flex rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-900"
        >
          Invite members
        </Link>
      </GatedAction>
    </section>
  );
}
