export const SUPER_ADMINS = [
  "aurelie.godin@nova-serenity.fr",
  "fabien.scheltien@nova-serenity.fr",
] as const;
export const MAX_FAILURES = 5;
export const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
export const BLOCK_DURATION_MS = 15 * 60 * 1000;
export type StoreRole = "super_admin" | "accueil";
export function resolveStoreRole(email: string, roles: string[], siteId: string | null): StoreRole {
  if (
    SUPER_ADMINS.some((admin) => admin === email.trim().toLowerCase()) ||
    roles.includes("super_admin")
  )
    return "super_admin";
  if (!siteId) throw new Error("Ce compte Nova Store n'a pas d'accès à un site.");
  return "accueil";
}
export function canManageContent(role: string | null) {
  return role === "super_admin";
}
export function canManageGuides(role: string | null) {
  return role === "super_admin";
}
