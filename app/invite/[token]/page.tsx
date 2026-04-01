import Link from "next/link";

import { acceptInvite } from "@/actions/members";
import { createServerClient } from "@/lib/supabase/server";
import { verifyInviteToken } from "@/lib/utils/invites";

type InvitePageProps = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
};

const inviteErrorMessages: Record<string, string> = {
  invalid_token: "This invite link is invalid or has been tampered with.",
  email_mismatch: "You are signed in with a different email than the invited address.",
  invite_not_found: "This invite could not be found.",
  already_used: "This invite has already been used.",
  expired: "This invite has expired. Ask your admin for a new invite.",
  plan_limit_reached: "This workspace has reached its member limit for the current plan.",
};

export default async function InvitePage({ params, searchParams }: InvitePageProps) {
  const { token } = await params;
  const query = await searchParams;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let tokenPreview: { email: string; role: string } | null = null;
  if (!query.error) {
    try {
      const verified = await verifyInviteToken(token);
      tokenPreview = {
        email: verified.email,
        role: verified.role,
      };
    } catch {
      tokenPreview = null;
    }
  }

  const errorMessage = query.error ? inviteErrorMessages[query.error] ?? "Unable to accept invite." : undefined;

  return (
    <main className="mx-auto flex min-h-full w-full max-w-2xl flex-1 flex-col px-6 py-12">
      <h1 className="text-2xl font-semibold text-zinc-900">Accept invite</h1>

      {errorMessage ? (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errorMessage}
        </p>
      ) : null}

      {!errorMessage && tokenPreview ? (
        <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-700">
          <p>
            Invited email: <span className="font-medium text-zinc-900">{tokenPreview.email}</span>
          </p>
          <p className="mt-1">
            Role: <span className="font-medium text-zinc-900">{tokenPreview.role}</span>
          </p>
        </div>
      ) : null}

      {!user ? (
        <p className="mt-4 text-sm text-zinc-600">
          You need to <Link className="underline" href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}>log in</Link> with the invited email first.
        </p>
      ) : !errorMessage ? (
        <form action={acceptInvite} className="mt-6">
          <input type="hidden" name="token" value={token} />
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
          >
            Accept invite
          </button>
        </form>
      ) : null}
    </main>
  );
}
