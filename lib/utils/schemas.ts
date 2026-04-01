import { z } from "zod";

import { type OrgRole } from "@/lib/utils/roles";

const roleEnumValues: [OrgRole, ...OrgRole[]] = [
  "owner",
  "admin",
  "member",
  "viewer",
];

export const inviteSchema = z.object({
  email: z.email("Invalid email address"),
  role: z.enum(roleEnumValues),
});

export const createOrgSchema = z.object({
  name: z.string().min(2).max(80),
});

export const updateOrgSchema = z.object({
  orgId: z.uuid("Invalid organization id"),
  name: z.string().min(2).max(80),
});

export const signInSchema = z.object({
  email: z.email("Invalid email address"),
  password: z.string().min(8).max(128),
  next: z.string().optional(),
});

export const signUpSchema = z.object({
  email: z.email("Invalid email address"),
  password: z.string().min(8).max(128),
});

export const resetPasswordSchema = z.object({
  email: z.email("Invalid email address"),
});

export const switchOrgSchema = z.object({
  orgId: z.uuid("Invalid organization id"),
  next: z.string().optional(),
});

export const inviteTokenSchema = z.object({
  token: z.string().min(20),
});

export const inviteMemberFormSchema = z.object({
  orgId: z.uuid("Invalid organization id"),
  email: z.email("Invalid email address"),
  role: z.enum(roleEnumValues),
});

export const updateMemberRoleSchema = z.object({
  orgId: z.uuid("Invalid organization id"),
  memberId: z.uuid("Invalid member id"),
  role: z.enum(roleEnumValues),
});

export const removeMemberSchema = z.object({
  orgId: z.uuid("Invalid organization id"),
  memberId: z.uuid("Invalid member id"),
});

export const createProjectSchema = z.object({
  orgId: z.uuid("Invalid organization id"),
  name: z.string().min(2).max(100, "Project name must be 100 characters or less"),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  description: z.string().max(500, "Description must be 500 characters or less").optional(),
});

export const uploadFileSchema = z.object({
  orgId: z.uuid("Invalid organization id"),
  fileName: z.string().min(1).max(255),
  fileSize: z.number().int().positive("File size must be positive"),
});
