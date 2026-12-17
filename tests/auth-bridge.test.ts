import { expect, test } from "bun:test";
import { mapAyraRole } from "../src/lib/auth-bridge";

test("maps AYRA franchise and reseller owner roles", () => {
  expect(mapAyraRole("franchise_owner")).toBe("franchise");
  expect(mapAyraRole("franchise")).toBe("franchise");
  expect(mapAyraRole("reseller_owner")).toBe("reseller");
  expect(mapAyraRole("reseller")).toBe("reseller");
});

test("does not expose unsupported AYRA roles", () => {
  expect(mapAyraRole("super_admin")).toBeNull();
  expect(mapAyraRole("client")).toBeNull();
  expect(mapAyraRole("author")).toBeNull();
});
