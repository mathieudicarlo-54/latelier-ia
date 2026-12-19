"use client";

import { useState } from "react";
import { Lock, Mail, ShieldCheck, Sparkles, User, X } from "lucide-react";

interface AuthModalProps {
  demoMode: boolean;
  onClose: () => void;
  onSupabaseSignIn: (email: string, password: string) => Promise<void>;
  onSupabaseSignUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<string | null>;
  onDemoLogin: (asAdmin: boolean, name?: string) => void;
}

export default function AuthModal({
  demoMode,
  onClose,
  onSupabaseSignIn,
  onSupabaseSignUp,
  onDemoLogin,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (demoMode) {
      onDemoLogin(false, displayName.trim() || email.split("@")[0] || "Créateur");
      onClose();
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        await onSupabaseSignIn(email.trim(), password);
        onClose();
      } else {
        const msg = await onSupabaseSignUp(
          email.trim(),
          password,
          displayName.trim() || email.split("@")[0] || "Créateur"
        );
        if (msg) {
          setInfo(msg);
        } else {
          onClose();
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de se connecter. Vérifie tes identifiants."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-scale-in relative w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-slate-900"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            Compte créateur
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {mode === "signin" ? "Connexion" : "Créer un compte"}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pas besoin de compte pour explorer, voter ou commenter. Le compte
            sert uniquement à proposer tes créations.
          </p>
        </div>

        {demoMode && (
          <div className="mb-5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-300">
              Mode démo locale actif
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Supabase n&apos;est pas encore connecté. Teste tout de suite en un
              clic :
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onDemoLogin(false, "Mathieu");
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-white/15 dark:bg-white/10 dark:text-white"
              >
                <User className="h-3.5 w-3.5" />
                Tester Créateur
              </button>
              <button
                type="button"
                onClick={() => {
                  onDemoLogin(true, "Mathieu (Admin)");
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Tester Admin
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nom / Pseudo de créateur
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex. Mathieu & Victor"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="toi@exemple.com"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
          {info && (
            <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-300">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
          >
            {loading
              ? "Patiente un instant..."
              : mode === "signin"
              ? "Se connecter"
              : "Créer mon compte créateur"}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
          {mode === "signin" ? (
            <>
              Pas encore de compte ?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setInfo(null);
                }}
                className="font-semibold text-violet-600 hover:underline dark:text-violet-400"
              >
                Créer un compte
              </button>
            </>
          ) : (
            <>
              Déjà inscrit ?{" "}
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setInfo(null);
                }}
                className="font-semibold text-violet-600 hover:underline dark:text-violet-400"
              >
                Se connecter
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
