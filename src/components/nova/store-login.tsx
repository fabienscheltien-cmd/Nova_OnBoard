import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { LogIn, ArrowUpRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { loginWithStore } from "@/lib/store-login.functions";
import photo from "@/assets/nova-reception.jpg.asset.json";
export function StoreLogin() {
  const login = useServerFn(loginWithStore);
  const navigate = useNavigate();
  const client = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await login({ data: { email, password } });
      setPassword("");
      if ("error" in result) {
        setError(result.error ?? "Connexion impossible.");
        return;
      }
      await client.cancelQueries();
      client.clear();
      await supabase.auth.signOut({ scope: "local" });
      const session = await supabase.auth.verifyOtp({
        token_hash: result.tokenHash,
        type: "magiclink",
      });
      if (session.error) {
        setError("Connexion impossible. Réessayez.");
        return;
      }
      await client.invalidateQueries({ queryKey: ["nova-access"] });
      await navigate({
        to: result.role === "super_admin" ? "/administration" : "/apprenants",
        replace: true,
      });
    } catch {
      setError("La connexion est momentanément indisponible. Réessayez.");
    } finally {
      setBusy(false);
      setPassword("");
    }
  }
  return (
    <main>
      <section className="welcome-hero">
        <img src={photo.url} alt="Une hôtesse Nova au comptoir d’accueil" className="hero-photo" />
        <div className="hero-shade" />
        <div className="hero-content">
          <span className="hero-eyebrow">VOTRE ESPACE D’INTÉGRATION</span>
          <h1>Nova Onboard</h1>
          <p>Les clés pour accueillir avec confiance.</p>
          <Button asChild className="hero-cta">
            <a href="https://nova-store1.lovable.app">
              Ouvrir depuis le Nova Store <ArrowUpRight />
            </a>
          </Button>
        </div>
      </section>
      <section className="mx-auto w-full max-w-lg px-6 py-10">
        <h2 className="text-xl font-semibold">Se connecter avec mes identifiants Nova Store</h2>
        <form onSubmit={submit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="store-email" className="mb-2 block text-sm font-medium">
              E-mail
            </label>
            <Input
              id="store-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={busy}
            />
          </div>
          <div>
            <label htmlFor="store-password" className="mb-2 block text-sm font-medium">
              Mot de passe
            </label>
            <Input
              id="store-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? <Loader2 className="animate-spin" /> : <LogIn />}Se connecter
          </Button>
          <a
            className="block text-center text-sm text-muted-foreground underline"
            href="https://nova-store1.lovable.app"
          >
            Mot de passe oublié ?
          </a>
        </form>
      </section>
    </main>
  );
}
