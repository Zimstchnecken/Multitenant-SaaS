import { redirect } from "next/navigation";

import { OrgProvider } from "@/components/org/OrgProvider";
import { Sidebar } from "@/components/org/Sidebar";
import { createServerClient } from "@/lib/supabase/server";
import { getCurrentOrg, getUserOrganizations } from "@/lib/utils/org";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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

  const organizations = await getUserOrganizations(user.id);

  return (
    <OrgProvider
      value={{
        role: membership.role,
        org: membership.organizations,
        organizations,
      }}
    >
      <div className="flex min-h-full flex-1 flex-col bg-zinc-50/60 lg:flex-row">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </OrgProvider>
  );
}
