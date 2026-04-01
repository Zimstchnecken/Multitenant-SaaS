"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createAdminClient } from "@/lib/supabase/admin";
import { createServerClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/utils/roles.server";
import { getCurrentOrg, setActiveOrg } from "@/lib/utils/org";
import { createOrgSchema, switchOrgSchema, updateOrgSchema } from "@/lib/utils/schemas";

function slugifyOrgName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function createFallbackSlug(baseSlug: string) {
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  return `${baseSlug}-${randomSuffix}`;
}

export async function createOrganization(input: { name: string }) {
  const parsed = createOrgSchema.parse(input);
  const supabase = await createServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("Unauthorized");
  }

  const admin = createAdminClient();
  const baseSlug = slugifyOrgName(parsed.name);

  const primarySlug = baseSlug || `org-${Math.random().toString(36).slice(2, 8)}`;

  const tryInsert = async (slug: string) => {
    return await admin
      .from("organizations")
      .insert({ name: parsed.name, slug })
      .select("id")
      .single();
  };

  let { data, error } = await tryInsert(primarySlug);

  if (error && error.code === "23505") {
    const fallbackSlug = createFallbackSlug(primarySlug);
    ({ data, error } = await tryInsert(fallbackSlug));
  }

  if (error) {
    throw error;
  }

  if (!data?.id) {
    throw new Error("Failed to create organization");
  }

  const { error: memberError } = await admin.from("org_members").upsert(
    {
      org_id: data.id,
      user_id: user.id,
      role: "owner",
      joined_at: new Date().toISOString(),
    },
    {
      onConflict: "org_id,user_id",
    }
  );

  if (memberError) {
    throw memberError;
  }

  revalidatePath("/dashboard");
  return data;
}

export async function createOrganizationFromOnboarding(formData: FormData) {
  try {
    const name = formData.get("name");
    const parsed = createOrgSchema.parse({ name });

    const data = await createOrganization({ name: parsed.name });
    if (!data?.id) {
      redirect("/onboarding?error=create_failed");
    }

    await setActiveOrg(data.id);
    redirect("/dashboard");
  } catch (error: unknown) {
    const candidate = error as { code?: string; message?: string };
    const message = candidate?.message ?? "";

    // Log the actual error for debugging
    console.error("[createOrganizationFromOnboarding] Error:", {
      code: candidate?.code,
      message,
      fullError: error,
    });

    // Handle empty-schema bootstrapping errors with a user-friendly path.
    if (
      candidate?.code === "PGRST205" ||
      message.includes("Could not find the table 'public.organizations'")
    ) {
      redirect("/onboarding?error=schema_missing");
    }

    redirect("/onboarding?error=create_failed");
  }
}

export async function switchOrganization(formData: FormData) {
  const parsed = switchOrgSchema.parse({
    orgId: formData.get("orgId"),
    next: formData.get("next") ?? undefined,
  });

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: membership, error } = await supabase
    .from("org_members")
    .select("id")
    .eq("org_id", parsed.orgId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !membership) {
    throw new Error("Forbidden");
  }

  await setActiveOrg(parsed.orgId);
  revalidatePath("/dashboard");
  revalidatePath("/settings");

  if (parsed.next && parsed.next.startsWith("/")) {
    redirect(parsed.next);
  }

  redirect("/dashboard");
}

export async function getCurrentOrgId() {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const membership = await getCurrentOrg(user.id);
  if (!membership?.organizations?.id) {
    throw new Error("Organization not found");
  }

  return { orgId: membership.organizations.id };
}

export async function updateOrganizationSettings(formData: FormData) {
  const parsed = updateOrgSchema.parse({
    orgId: formData.get("orgId"),
    name: formData.get("name"),
  });

  await requireRole(parsed.orgId, ["owner", "admin"]);

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("organizations")
    .update({ name: parsed.name })
    .eq("id", parsed.orgId);

  if (error) {
    redirect("/settings/org?status=update_failed");
  }

  revalidatePath("/settings/org");
  revalidatePath("/dashboard");
  redirect("/settings/org?status=updated");
}
