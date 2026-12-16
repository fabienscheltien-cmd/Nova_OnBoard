import { describe, expect, it } from "vitest";
import {
  ATTEMPT_WINDOW_MS,
  BLOCK_DURATION_MS,
  MAX_FAILURES,
  canManageContent,
  canManageGuides,
  resolveStoreRole,
} from "./store-access";

describe("Nova Store access rules", () => {
  it("always makes Aurélie a super admin after verified Store login", () => {
    expect(resolveStoreRole("aurelie.godin@nova-serenity.fr", [], null)).toBe("super_admin");
  });

  it("always makes Fabien a super admin even with another Store role", () => {
    expect(resolveStoreRole("fabien.scheltien@nova-serenity.fr", ["accueil"], null)).toBe(
      "super_admin",
    );
  });

  it("recognizes a Store super admin", () => {
    expect(resolveStoreRole("admin@example.fr", ["super_admin"], null)).toBe("super_admin");
  });

  it("requires a site for reception access", () => {
    expect(() => resolveStoreRole("hotesse@example.fr", [], null)).toThrow(
      "Ce compte Nova Store n'a pas d'accès à un site.",
    );
  });

  it("allows reception access with a site", () => {
    expect(resolveStoreRole("hotesse@example.fr", [], "site-1")).toBe("accueil");
  });

  it("allows content management only to super admins", () => {
    expect(canManageContent("super_admin")).toBe(true);
    expect(canManageContent("accueil")).toBe(false);
    expect(canManageContent(null)).toBe(false);
  });

  it("allows guide management only to super admins", () => {
    expect(canManageGuides("super_admin")).toBe(true);
    expect(canManageGuides("accueil")).toBe(false);
    expect(canManageGuides(null)).toBe(false);
  });

  it("blocks after five failures for fifteen minutes", () => {
    expect(MAX_FAILURES).toBe(5);
    expect(ATTEMPT_WINDOW_MS).toBe(15 * 60 * 1000);
    expect(BLOCK_DURATION_MS).toBe(15 * 60 * 1000);
  });
});
