"use client";

import { useState } from "react";
import { CheckCircle2, Flag, X } from "lucide-react";

interface ReportModalProps {
  projectId: string;
  projectTitle: string;
  onClose: () => void;
  onSubmitReport: (
    projectId: string,
    reason: string,
    details: string
  ) => Promise<void>;
}

const REASONS = [
  "Contenu inapproprié ou hors-charte",
  "Spam ou soumission automatisée abusive",
  "Lien cassé ou trompeur",
  "Problème de droits / attribution",
  "Autre motif",
];

export default function ReportModal({
  projectId,
  projectTitle,
  onClose,
  onSubmitReport,
}: ReportModalProps) {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmitReport(projectId, reason, details.trim());
      setSent(true);
    } catch {
      setError("Impossible d'envoyer le signalement pour le moment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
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
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {sent ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
              Signalement transmis
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Merci d&apos;aider à garder L&apos;Atelier IA propre et fiable.
              L&apos;administrateur va vérifier cette fiche.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white dark:bg-white dark:text-slate-950"
            >
              Fermer
            </button>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                <Flag className="h-3.5 w-3.5" />
                Signaler une fiche
              </span>
              <h3 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
                {projectTitle}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Motif
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
                >
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Précisions (optionnel)
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Explique brièvement le problème constaté..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-rose-500">{error}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
                >
                  {submitting ? "Envoi..." : "Envoyer le signalement"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
