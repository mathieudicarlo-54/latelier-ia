"use client";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

export default function CommentDeleteButton({ onDelete }: { onDelete: () => Promise<void> }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!confirm) return;
    const t = window.setTimeout(() => setConfirm(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirm]);

  const handleClick = async () => {
    if (!confirm) { setConfirm(true); setError(null); return; }
    setBusy(true);
    try {
      await onDelete();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Suppression impossible.");
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      {error && <span className="text-[11px] text-rose-500">{error}</span>}
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-label={confirm ? "Confirmer la suppression du commentaire" : "Supprimer ce commentaire"}
        title={confirm ? "Cliquer pour confirmer" : "Supprimer ce commentaire"}
        className={"inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-60 " + (confirm ? "bg-rose-500 text-white hover:bg-rose-600" : "text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10")}
      >
        <Trash2 className="h-3 w-3" />
        <span>{busy ? "Suppression..." : confirm ? "Confirmer" : "Supprimer"}</span>
      </button>
    </span>
  );
}
