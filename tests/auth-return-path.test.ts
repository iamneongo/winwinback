import assert from "node:assert/strict";
import { test } from "node:test";
import { dashboardReturnPath } from "../src/lib/auth/return-path";

test("account deletion remains reachable after login without opening external redirects", () => {
  assert.equal(dashboardReturnPath("/xoa-tai-khoan"), "/xoa-tai-khoan");
  assert.equal(dashboardReturnPath("/dashboard?tab=wallet"), "/dashboard?tab=wallet");
  for (const unsafe of ["//attacker.invalid", "https://attacker.invalid/xoa-tai-khoan", "/\\attacker.invalid", "/admin", "/xoa-tai-khoan/../admin", null])
    assert.equal(dashboardReturnPath(unsafe), "/dashboard");
});
