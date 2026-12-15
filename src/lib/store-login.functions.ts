import { createServerFn } from "@tanstack/react-start";
export const loginWithStore = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    if (
      !input ||
      typeof input !== "object" ||
      !("email" in input) ||
      !("password" in input) ||
      typeof input.email !== "string" ||
      typeof input.password !== "string" ||
      input.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) ||
      input.password.length < 1 ||
      input.password.length > 4096
    )
      throw new Error("E-mail ou mot de passe incorrect.");
    return { email: input.email.trim().toLowerCase(), password: input.password };
  })
  .handler(async ({ data }) => {
    const url = process.env["STORE_SUPABASE_URL"];
    const key = process.env["STORE_SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) return { error: "La connexion Nova Store n’est pas encore configurée." };
    const { authenticateStore } = await import("./store-login.server");
    try {
      return await authenticateStore(url, key, data);
    } catch {
      return { error: "La connexion est momentanément indisponible. Réessayez." };
    }
  });
