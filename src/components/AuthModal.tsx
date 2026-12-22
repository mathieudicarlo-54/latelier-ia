"use client";

import { getSupabaseClient } from "@/lib/supabase";
import { useState } from "react";
import { Lock, Mail, ShieldCheck, Sparkles, User, X } from "lucide-react";

interface AuthModalProps {
  recoveryUserId: string | null;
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
  recoveryUserId,
  demoMode,
  onClose,
  onSupabaseSignIn,
  onSupabaseSignUp,
  onDemoLogin,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot" | "reset">(recoveryUserId ? "reset" : "signin");
  const [repeat, setRepeat] = useState("");
  const [done, setDone] = useState(false);
  const title = { signin: "Connexion", signup: "Créer un compte", forgot: "Mot de passe oublié", reset: "Nouveau mot de passe" }[mode];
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
      onDemoLogin(false, displayName.trim() || "Créateur");
      onClose();
      return;
    }

    setLoading(true);
    try {
      if (mode === "forgot" || mode === "reset") {
        const client = getSupabaseClient();
        if (!client) throw new Error("Service indisponible.");
        if (mode === "forgot") {
          const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: window.location.origin + "/",
          });
          if (error) {
            setError(error.status === 429 ? "Trop de demandes. Réessaie dans quelques minutes." : "Envoi impossible. Réessaie plus tard.");
            return;
          }
          setInfo("Si un compte existe pour cette adresse, tu recevras un lien. Pense à vérifier les courriers indésirables.");
        } else {
          if (password !== repeat) {
            setError("Les deux mots de passe doivent être identiques.");
            return;
          }
          const { data, error: sessionError } = await client.auth.getUser();
          if (!recoveryUserId || sessionError || data.user?.id !== recoveryUserId) {
            setError("Ce lien a expiré ou le compte a changé. Demande un nouveau lien.");
            return;
          }
          const { error } = await client.auth.updateUser({ password });
          if (error) {
            setError("Modification refusée. Choisis un mot de passe différent ou demande un nouveau lien.");
            return;
          }
          setPassword("");
          setRepeat("");
          setInfo("Ton mot de passe a bien été modifié.");
        }
        setDone(true);
      } else if (mode === "signin") {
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
      aria-modal="true" aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-scale-in relative max-h-[90dvh] overflow-y-auto w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-slate-900"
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
            {title}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === "forgot" ? "Indique ton adresse pour recevoir un lien de réinitialisation."
              : mode === "reset" ? "Choisis un mot de passe unique pour ton compte SONGEVIA."
              : "Tu peux explorer, évaluer et commenter sans compte. Connecte-toi pour proposer tes créations."}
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
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  onDemoLogin(false, "STRALYKO");
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-white/15 dark:bg-white/10 dark:text-white"
              >
                <User className="h-3.5 w-3.5" />
                Aperçu Créateur (démo)
              </button>
              <button
                type="button"
                onClick={() => {
                  onDemoLogin(true, "Admin (démo)");
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Aperçu Admin (démo)
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {!done && <>
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nom / Pseudo de créateur
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text" autoComplete="nickname" aria-label="Pseudo"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex. STRALYKO"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
                />
              </div>
            </div>
          )}

          {mode !== "reset" && <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email" autoComplete="email" aria-label="Adresse e-mail"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="toi@exemple.com"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              />
            </div>
          </div>}

          {mode !== "forgot" && <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password" aria-label="Mot de passe"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={mode === "signin" ? 1 : 12}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signin" ? "Mot de passe" : "12 caractères minimum"}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              />
            </div>
          </div>}
          {mode === "reset" && <label className="block text-sm">
            Confirme ton mot de passe
            <input required type="password" autoComplete="new-password" value={repeat}
              onChange={e => setRepeat(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-400 bg-transparent p-3" />
          </label>}
          {!demoMode && mode === "signin" && <button type="button" disabled={loading}
            onClick={() => { setPassword(""); setMode("forgot"); setError(null); setInfo(null); }}
            className="text-sm font-semibold text-violet-700 hover:underline dark:text-violet-300">
            Mot de passe oublié ?
          </button>}
          </>}
          {error && (
            <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
          {info && (
            <p role="status" className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-300">
              {info}
            </p>
          )}

          <button
            type={done ? "button" : "submit"}
            onClick={done ? onClose : undefined}
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-700 py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
          >
            {done ? "Fermer" : loading
              ? "Patiente un instant..."
              : mode === "forgot" ? "Envoyer le lien"
              : mode === "reset" ? "Enregistrer le mot de passe"
              : mode === "signin"
              ? "Se connecter"
              : "Créer mon compte créateur"}
          </button>
        </form>

        {!loading && mode !== "reset" && <div className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
          {mode === "signin" ? (
            <>
              Pas encore de compte ?{" "}
              <button
                type="button"
                onClick={() => {
                  setPassword(""); setMode("signup");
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
                  setDone(false); setPassword(""); setMode("signin");
                  setError(null);
                  setInfo(null);
                }}
                className="font-semibold text-violet-600 hover:underline dark:text-violet-400"
              >
                Se connecter
              </button>
            </>
          )}
        </div>}
      </div>
    </div>
  );
}
