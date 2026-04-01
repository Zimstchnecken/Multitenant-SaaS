import { describe, expect, it } from "vitest";

import { hasPermission } from "@/lib/utils/roles";

describe("billing guard permissions", () => {
  it("allows owners to manage billing", () => {
    expect(hasPermission("owner", "manage_billing")).toBe(true);
  });

  it("blocks admins from managing billing", () => {
    expect(hasPermission("admin", "manage_billing")).toBe(false);
  });
});
