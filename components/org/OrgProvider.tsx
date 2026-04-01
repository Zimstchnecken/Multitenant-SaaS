"use client";

import { createContext, useContext } from "react";

import { type OrgRole } from "@/lib/utils/roles";

type Org = {
  id: string;
  name: string;
  slug: string;
  plan: string;
};

type OrgContextValue = {
  role: OrgRole;
  org: Org;
  organizations: Array<{
    role: OrgRole;
    organizations: Org;
  }>;
};

const OrgContext = createContext<OrgContextValue | null>(null);

export function OrgProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: OrgContextValue;
}) {
  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>;
}

export function useOrg() {
  const context = useContext(OrgContext);
  if (!context) {
    throw new Error("useOrg must be used within OrgProvider");
  }

  return context;
}
