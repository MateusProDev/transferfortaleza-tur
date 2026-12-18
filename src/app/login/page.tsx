"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { sendAdminPasswordReset, signInWithEmail, logoutAdmin } from "@/lib/firebase/client";

const ADMIN_EMAILS = ['mateusprodev@gmail.com', 'contato@transferfortalezatur.com.br'];

function LoginForm() {
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get("redirect") || "/admin/dashboard";
  const redirect = requestedRedirect.startsWith("/admin/") && !requestedRedirect.startsWith("//")
    ? requestedRedirect
    : "/admin/dashboard";
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResetMessage("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (!ADMIN_EMAILS.includes(normalizedEmail)) {
        throw new Error("Este e-mail não tem permissão para acessar o painel.");
      }

      const user = await signInWithEmail(normalizedEmail, password);
      const userEmail = (user.email || '').toLowerCase();
      if (!ADMIN_EMAILS.includes(userEmail)) {
        throw new Error("Este e-mail não tem permissão para acessar o painel.");
      }

      const token = await user.getIdToken(true);

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token, email: userEmail }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro ao criar sessão');
      }

      window.location.assign(redirect);
    } catch (loginError) {
      console.error("[login] Admin authentication failed:", loginError);
      setError(loginError instanceof Error ? loginError.message : "Erro ao entrar no painel.");
      await logoutAdmin();
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset() {
    setError("");
    setResetMessage("");

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError("Informe seu e-mail para receber o link de redefinição.");
      return;
    }
    if (!ADMIN_EMAILS.includes(normalizedEmail)) {
      setError("Este e-mail não tem permissão para acessar o painel.");
      return;
    }

    setResetLoading(true);
    try {
      await sendAdminPasswordReset(normalizedEmail);
      setResetMessage("Enviamos um link de redefinição para o seu e-mail.");
    } catch (resetError) {
      console.error("[login] Password reset failed:", resetError);
      const code = resetError && typeof resetError === "object" && "code" in resetError
        ? String(resetError.code)
        : "";
      if (code === "auth/user-not-found") {
        setError("Não encontramos uma conta com este e-mail.");
      } else if (code === "auth/invalid-email") {
        setError("Informe um endereço de e-mail válido.");
      } else if (code === "auth/too-many-requests") {
        setError("Muitas tentativas. Aguarde um pouco e tente novamente.");
      } else {
        setError("Não foi possível enviar o link. Verifique sua conexão e tente novamente.");
      }
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Acesso restrito
        </p>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          Admin Transfer Fortaleza Tur
        </h1>

        <form onSubmit={handleEmailLogin} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
              Senha
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={handlePasswordReset}
              disabled={loading || resetLoading}
              className="mt-2 text-sm font-medium text-slate-700 underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resetLoading ? "Enviando link..." : "Esqueceu sua senha? Redefinir senha"}
            </button>
          </div>

          {error && (
            <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {resetMessage && (
            <div role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-700">
              {resetMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || resetLoading}
            className="w-full rounded-md bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-slate-500">
          E-mails permitidos: {ADMIN_EMAILS.join(', ')}
        </p>
      </div>
    </div>
  );
}

export default function AdminLogin() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Carregando...</div>}>
      <LoginForm />
    </Suspense>
  );
}
