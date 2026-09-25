import assert from "node:assert/strict";
import { test } from "node:test";

import { UserRole } from "@/types";

import { canOperateDealOnProperty } from "./deal-entry.ts";

test("listing consultant may operate on their file", () => {
  assert.equal(
    canOperateDealOnProperty("owner", "owner", UserRole.CONSULTANT),
    true,
  );
});

test("agency teammate may not operate on another consultant file", () => {
  assert.equal(
    canOperateDealOnProperty("owner", "teammate", UserRole.CONSULTANT),
    false,
  );
});

test("manager and super admin may operate on any file", () => {
  assert.equal(
    canOperateDealOnProperty("owner", "mgr", UserRole.MANAGER),
    true,
  );
  assert.equal(
    canOperateDealOnProperty("owner", "sa", UserRole.SUPER_ADMIN),
    true,
  );
});
