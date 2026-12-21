"use client";

import { useState } from "react";
import { CheckCircle2, Mail, Send } from "lucide-react";

const REQUEST_TYPES = [
  { value: "acces", label: "Droit d'accès à mes données" },
  { value: "rectification", label: "Droit de rectification" },
  { value: "effacement", label: "Droit à l'effacement (compte / médias)" },
  { value: "opposition", label: "Droit d'opposition" },
  { value: "portabilite", label: "Droit à la portabilité" },
  { value: "autre", label: "Autre question confidentialité / RGPD" },
] as const;

const STUDIO_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";

export default function PrivacyRequestForm() {
  const [requestType, setRequestType] = useState<string>("acces");
  const [replyEmail, setReplyEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/privacy-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestType,
          replyEmail: replyEmail.trim(),
          message: message.trim(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body?.ok) {
        setError(
          body?.error || "Impossible d'envoyer ta demande pour le moment."
        );
        return;
      }
      setSent(true);
      setReplyEmail("");
      setMessage("");
    } catch {
      setError("Connexion impossible. Réessaie dans un instant.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 space-y-4">
      {STUDIO_EMAIL && (
        <p className="flex items-center gap-2 text-xs text-slate-300">
          <Mail className="h-3.5 w-3.5 text-emerald-400" />
          <span>
            Adresse dédiée :{" "}
            <a
              href={`mailto:${STUDIO_EMAIL}`}
              className="font-semibold text-emerald-300 underline hover:text-emerald-200"
            >
              {STUDIO_EMAIL}
            </a>
          </span>
        </p>
      )}

      {sent ? (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div>
            <p className="font-semibold text-white">
              Demande RGPD bien enregistrée
            </p>
            <p className="mt-1 text-xs text-emerald-100/90">
              STRALYKO traitera ta demande dans les meilleurs délais (au plus tard
              sous 30 jours, et sous 72 h pour tout nettoyage résiduel de médias)
              à l&apos;adresse e-mail que tu as indiquée.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rgpd-type"
                className="mb-1 block text-xs font-semibold text-slate-200"
              >
                Objet de la demande
              </label>
              <select
                id="rgpd-type"
                value={requestType}
                onChange={(e) => setRequestType(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
              >
                {REQUEST_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="rgpd-email"
                className="mb-1 block text-xs font-semibold text-slate-200"
              >
                E-mail pour te répondre
              </label>
              <input
                id="rgpd-email"
                type="email"
                required
                maxLength={160}
                placeholder="ton-email@exemple.fr"
                value={replyEmail}
                onChange={(e) => setReplyEmail(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="rgpd-message"
              className="mb-1 block text-xs font-semibold text-slate-200"
            >
              Précise ta demande (nom de créateur, fiche concernée, etc.)
            </label>
            <textarea
              id="rgpd-message"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              placeholder="Décris ta demande RGPD (minimum 10 caractères)..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{busy ? "Envoi en cours..." : "Envoyer ma demande RGPD"}</span>
          </button>
        </form>
      )}
    </div>
  );
}
