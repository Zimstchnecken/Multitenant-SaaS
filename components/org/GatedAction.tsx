"use client";

import { useOrg } from "@/components/org/OrgProvider";
import { hasPermission, type Permission } from "@/lib/utils/roles";

export function GatedAction({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { role } = useOrg();

  if (!hasPermission(role, permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
