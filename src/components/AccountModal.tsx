"use client";

import { useState } from "react";
import { AlertTriangle, LogOut, Trash2, UserRound, X } from "lucide-react";

import { PhotoEditor, type PhotoProps } from "./ProfilePhoto";

type Props = PhotoProps & {
  demoMode: boolean;
  onClose: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<string | null>;
};

export default function AccountModal({ userId, jpeg, saved, name, demoMode, onClose, onSignOut, onDeleteAccount }: Props) {
  const [step, setStep] = useState<"menu" | "confirm">("menu");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirmDelete = async () => {
    setBusy(true);
    setError(null);
    const err = await onDeleteAccount();
    if (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mon compte"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] overflow-y-auto w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-[#0d1226] sm:rounded-3xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-400 text-white">
              <UserRound className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">Mon compte</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{name}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Fermer" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === "menu" ? (
          <div className="space-y-4">
            {!demoMode && <PhotoEditor {...{userId,name,jpeg,saved,busy,setBusy}} />}

            <button
              type="button"
              disabled={busy} onClick={onSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
              <span>Se déconnecter</span>
            </button>
            <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-4">
              <p className="text-sm font-semibold text-rose-600 dark:text-rose-300">Zone sensible</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Tu peux te désinscrire à tout moment. Tes données seront effacées.
              </p>
              <button
                type="button"
                onClick={() => setStep("confirm")}
                disabled={demoMode || busy}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Supprimer mon compte</span>
              </button>
              {demoMode && <p className="mt-1 text-[11px] text-slate-500">Indisponible en mode démo.</p>}
            </div>
          </div>
        ) : (
          <div className="space-y-4">

            <div className="flex gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
              <div className="text-sm">
                <p className="font-semibold text-rose-600 dark:text-rose-300">Supprimer définitivement ton compte ?</p>
                <p className="mt-1 text-slate-700 dark:text-slate-300">
                  Cette action est définitive. Ton compte, ton profil et les créations liées à ton compte seront supprimés.
                </p>
              </div>
            </div>
            {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => { setStep("menu"); setError(null); }}
                disabled={busy}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-70"
              >
                <Trash2 className="h-4 w-4" />
                <span>{busy ? "Suppression..." : "Oui, supprimer définitivement"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
