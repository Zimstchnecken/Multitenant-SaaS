"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createServerClient } from "@/lib/supabase/server";
import {
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/utils/schemas";

function getOriginFromHeaders(host: string | null) {
  if (!host) {
    return "http://localhost:3000";
  }

  const isLocalHost = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const protocol = isLocalHost ? "http" : "https";
  return `${protocol}://${host}`;
}

export async function signInWithPassword(formData: FormData) {
  const parsed = signInSchema.parse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });

  const supabase = await createServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.email,
    password: parsed.password,
  });

  if (error) {
    redirect("/login?error=invalid_credentials");
  }

  const nextPath = parsed.next?.startsWith("/") ? parsed.next : "/dashboard";
  redirect(nextPath || "/dashboard");
}

export async function signUpWithPassword(formData: FormData) {
  const parsed = signUpSchema.parse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  const host = (await headers()).get("host");
  const origin = getOriginFromHeaders(host);
  const supabase = await createServerClient();

  const { error } = await supabase.auth.signUp({
    email: parsed.email,
    password: parsed.password,
    options: {
      emailRedirectTo: `${origin}/callback?next=/onboarding`,
    },
  });

  if (error) {
    redirect("/signup?error=signup_failed");
  }

  redirect("/login?message=check_email");
}

export async function sendPasswordResetEmail(formData: FormData) {
  const parsed = resetPasswordSchema.parse({
    email: formData.get("email"),
  });

  const host = (await headers()).get("host");
  const origin = getOriginFromHeaders(host);
  const supabase = await createServerClient();

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.email, {
    redirectTo: `${origin}/callback?next=/dashboard`,
  });

  if (error) {
    redirect("/forgot-password?error=reset_failed");
  }

  redirect("/forgot-password?message=check_email");
}

export async function signOut() {
  const supabase = await createServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
