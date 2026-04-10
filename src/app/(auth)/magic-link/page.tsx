"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function MagicLinkPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) {
      setError("Não foi possível enviar o link. Verifique o e-mail.");
      setLoading(false);
      return;
    }

    setSent(true);
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-movify-light px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-10">
          <span className="font-display text-4xl font-bold tracking-tight text-movify-dark mb-1">
            movify
          </span>
          <span className="text-[10px] tracking-[0.35em] font-medium text-movify-gray uppercase">
            digital
          </span>
        </div>

        <div className="bg-movify-white rounded-2xl border border-movify-border p-8 shadow-sm">
          {sent ? (
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-movify-cream flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-movify-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-movify-dark mb-2">
                Link enviado!
              </h2>
              <p className="text-sm text-movify-gray mb-6">
                Verifique sua caixa de entrada em{" "}
                <strong>{email}</strong> e clique no link para entrar.
              </p>
              <Button variant="secondary" onClick={() => setSent(false)} className="w-full">
                Usar outro e-mail
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-lg font-semibold text-movify-dark mb-2">
                Link mágico
              </h1>
              <p className="text-sm text-movify-muted mb-6">
                Enviaremos um link de acesso para o seu e-mail.
              </p>
              <form onSubmit={handleSend} className="flex flex-col gap-4">
                <Input
                  label="E-mail"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                {error && (
                  <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}
                <Button type="submit" loading={loading} size="lg" className="w-full">
                  Enviar link
                </Button>
              </form>
            </>
          )}
        </div>

        <div className="text-center mt-4">
          <Link
            href="/login"
            className="text-sm text-movify-muted hover:text-movify-dark"
          >
            ← Voltar ao login
          </Link>
        </div>
      </div>
    </div>
  );
}
