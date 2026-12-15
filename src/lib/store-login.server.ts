import { createClient } from "@supabase/supabase-js";
import { resolveStoreRole } from "./store-access";
const incorrect = "E-mail ou mot de passe incorrect.";
const blocked = "Trop de tentatives échouées. Réessayez dans 15 minutes.";
export async function authenticateStore(
  url: string,
  key: string,
  credentials: { email: string; password: string },
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(credentials.email));
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const reservation = await supabaseAdmin.rpc("reserve_store_attempt", { _hash: hash });
  if (reservation.error) throw new Error("Unavailable");
  if (!reservation.data) return { error: blocked };
  const store = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(input instanceof Request ? input.headers : undefined);
        new Headers(init?.headers).forEach((value, name) => headers.set(name, value));
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  let identity: {
    userId: string;
    email: string;
    siteId: string | null;
    siteName: string | null;
    role: "accueil" | "super_admin";
  };
  try {
    const login = await store.auth.signInWithPassword(credentials);
    if (login.error || !login.data.user || !login.data.session) {
      const finish = await supabaseAdmin.rpc("finish_store_attempt", {
        _hash: hash,
        _success: false,
      });
      if (finish.error) throw new Error("Unavailable");
      return { error: finish.data ? blocked : incorrect };
    }
    const user = login.data.user;
    const email = user.email?.trim().toLowerCase();
    if (!email || email !== credentials.email) throw new Error("Invalid identity");
    const [profile, roles] = await Promise.all([
      store.from("profils").select("email,site_id").eq("user_id", user.id).maybeSingle(),
      store.from("user_roles").select("role").eq("user_id", user.id).limit(20),
    ]);
    if (profile.error || roles.error) throw new Error("Unavailable");
    const siteId = typeof profile.data?.["site_id"] === "string" ? profile.data["site_id"] : null;
    let role: "accueil" | "super_admin";
    try {
      role = resolveStoreRole(
        email,
        (roles.data ?? []).map((row) => String(row["role"])),
        siteId,
      );
    } catch {
      await supabaseAdmin.rpc("finish_store_attempt", { _hash: hash, _success: true });
      return { error: "Ce compte Nova Store n'a pas d'accès à un site." };
    }
    let siteName: string | null = null;
    if (siteId) {
      const site = await store.from("sites").select("nom").eq("id", siteId).maybeSingle();
      if (site.error || !site.data || typeof site.data["nom"] !== "string")
        throw new Error("Unavailable");
      siteName = site.data["nom"];
    }
    identity = { userId: user.id, email, siteId, siteName, role };
  } finally {
    await store.auth.signOut({ scope: "local" });
  }
  const finish = await supabaseAdmin.rpc("finish_store_attempt", { _hash: hash, _success: true });
  if (finish.error) throw new Error("Unavailable");
  // generateLink creates a passwordless account when the email is not registered.
  const link = await supabaseAdmin.auth.admin.generateLink({
    type: "magiclink",
    email: identity.email,
  });
  const userId = link.data?.user?.id;
  const tokenHash = link.data?.properties?.hashed_token;
  if (link.error || !userId || !tokenHash) throw new Error("Unavailable");
  const profile = await supabaseAdmin.from("profiles").upsert({
    user_id: userId,
    email: identity.email,
    store_user_id: identity.userId,
    site_id: identity.siteId,
    site_name: identity.siteName,
  });
  if (profile.error) throw new Error("Unavailable");
  const role = await supabaseAdmin
    .from("user_roles")
    .upsert({ user_id: userId, role: identity.role });
  if (role.error) throw new Error("Unavailable");
  return { tokenHash, role: identity.role };
}
