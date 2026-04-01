import "server-only";

import { createHash } from "crypto";
import { jwtVerify, SignJWT } from "jose";

import { type OrgRole } from "@/lib/utils/roles";

type InviteTokenPayload = {
  orgId: string;
  email: string;
  role: OrgRole;
};

function getInviteSecret() {
  const secret = process.env.INVITE_SIGNING_SECRET;
  if (!secret) {
    throw new Error("Missing INVITE_SIGNING_SECRET");
  }

  return new TextEncoder().encode(secret);
}

export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function signInviteToken(payload: InviteTokenPayload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getInviteSecret());
}

export async function verifyInviteToken(token: string) {
  const { payload } = await jwtVerify(token, getInviteSecret());

  const orgId = payload.orgId;
  const email = payload.email;
  const role = payload.role;

  if (typeof orgId !== "string" || typeof email !== "string" || typeof role !== "string") {
    throw new Error("Invalid invite token payload");
  }

  return {
    orgId,
    email,
    role: role as OrgRole,
  };
}
