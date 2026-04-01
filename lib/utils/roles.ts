export type OrgRole = "owner" | "admin" | "member" | "viewer";

export type Permission =
  | "manage_billing"
  | "delete_org"
  | "invite_members"
  | "remove_members"
  | "create_projects"
  | "edit_any_resource"
  | "edit_own_resource"
  | "read_all_resources";

const ROLE_ORDER: Record<OrgRole, number> = {
  viewer: 0,
  member: 1,
  admin: 2,
  owner: 3,
};

const PERMISSION_MIN_ROLE: Record<Permission, OrgRole> = {
  manage_billing: "owner",
  delete_org: "owner",
  invite_members: "admin",
  remove_members: "admin",
  create_projects: "member",
  edit_any_resource: "admin",
  edit_own_resource: "member",
  read_all_resources: "viewer",
};

export function hasPermission(role: OrgRole, permission: Permission): boolean {
  return ROLE_ORDER[role] >= ROLE_ORDER[PERMISSION_MIN_ROLE[permission]];
}
