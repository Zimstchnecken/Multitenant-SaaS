"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { signOut } from "@/actions/auth";
import { useOrg } from "@/components/org/OrgProvider";
import { OrgSwitcher } from "@/components/org/OrgSwitcher";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/projects", label: "Projects" },
  { href: "/storage", label: "Storage" },
  { href: "/settings/org", label: "Org Settings" },
  { href: "/settings/members", label: "Members" },
  { href: "/settings/billing", label: "Billing" },
] as const;

export function Sidebar() {
  const { org, role } = useOrg();
  const pathname = usePathname();

  return (
    <aside className="w-full border-b border-zinc-200 bg-white px-4 py-4 lg:min-h-screen lg:w-72 lg:border-b-0 lg:border-r lg:px-5 lg:py-6">
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
        <p className="truncate text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
          {org.name}
        </p>
        <p className="mt-1 text-sm text-zinc-600">Role: {role}</p>
        <OrgSwitcher />
      </div>

      <nav className="mt-5 grid gap-1 text-sm">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "rounded-lg px-3 py-2.5 font-medium transition",
                active
                  ? "bg-orange-100 text-orange-900"
                  : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <form action={signOut} className="mt-6">
        <button
          type="submit"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100"
        >
          Log out
        </button>
      </form>
    </aside>
  );
}
