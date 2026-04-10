"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError("E-mail ou senha incorretos.");
      setLoading(false);
      return;
    }

    // Profile role drives the redirect (middleware handles it on next navigation)
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .single();

    if (profile?.role === "admin") router.push("/admin/dashboard");
    else if (profile?.role === "member") router.push("/team/my-tasks");
    else router.push("/client/approve");

    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-movify-light px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="mb-3">
            <span className="font-display text-4xl font-bold tracking-tight text-movify-dark">
              movify
            </span>
          </div>
          <span className="text-[10px] tracking-[0.35em] font-medium text-movify-gray uppercase">
            digital
          </span>
        </div>

        {/* Card */}
        <div className="bg-movify-white rounded-2xl border border-movify-border p-8 shadow-sm">
          <h1 className="text-lg font-semibold text-movify-dark mb-6">
            Entrar na plataforma
          </h1>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <Input
              label="E-mail"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <Input
              label="Senha"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />

            {error && (
              <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <Button type="submit" loading={loading} size="lg" className="mt-1 w-full">
              Entrar
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-movify-border text-center">
            <p className="text-sm text-movify-muted mb-3">
              Prefere entrar sem senha?
            </p>
            <Link
              href="/magic-link"
              className="text-sm font-medium text-movify-dark underline underline-offset-4 hover:text-movify-charcoal"
            >
              Entrar com link mágico
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-movify-muted mt-6">
          © {new Date().getFullYear()} Movify Digital. Todos os direitos
          reservados.
        </p>
      </div>
    </div>
  );
}
