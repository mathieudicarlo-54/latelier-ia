"use client";

import { useEffect, useState } from "react";
import { Save, X } from "lucide-react";
import MediaUrlField from "./MediaUrlField";
import { CATEGORIES, type CategoryId, type Project, type TransparencyIdentity } from "@/lib/types";

interface EditProjectModalProps {
  project: Project;
  onClose: () => void;
  onSave: (projectId: string, updates: Partial<Project>) => Promise<void>;
  /** Les champs admin (statut, sélection) ne sont jamais envoyés par cette fenêtre. */
  isAdmin?: boolean;
}

const inputCls =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300";

export default function EditProjectModal({ project, onClose, onSave, isAdmin = false }: EditProjectModalProps) {
  const id = project.identity || ({} as TransparencyIdentity);
  const [title, setTitle] = useState(project.title);
  const [category, setCategory] = useState<CategoryId>(project.category);
  const [pitch, setPitch] = useState(project.pitch);
  const [description, setDescription] = useState(project.description || "");
  const [projectUrl, setProjectUrl] = useState(project.project_url || "");
  const [coverUrl, setCoverUrl] = useState(project.cover_url || "");
  const [audioUrl, setAudioUrl] = useState(project.audio_url || "");
  const [videoUrl, setVideoUrl] = useState(project.video_url || "");
  const [uploading, setUploading] = useState(false);
  const [tools, setTools] = useState(project.ai_tools.join(", "));
  const [concept, setConcept] = useState(id.concept || "");
  const [production, setProduction] = useState(id.production || "");
  const [graphics, setGraphics] = useState(id.graphics || "");
  const [artDirection, setArtDirection] = useState(id.art_direction || "");
  const [testing, setTesting] = useState(id.testing || "");
  const [pricing, setPricing] = useState<"Gratuit" | "Payant">(id.pricing || "Gratuit");
  const [priceAmount, setPriceAmount] = useState(id.price_amount || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 2) return setError("Le titre doit contenir au moins 2 caractères.");
    if (pitch.trim().length < 10) return setError("Le pitch doit contenir au moins 10 caractères.");
    const url = projectUrl.trim();
    if (url && !/^https?:\/\//i.test(url)) return setError("Le lien du projet doit commencer par http:// ou https://");
    setSaving(true);
    try {
      await onSave(project.id, {
        title: title.trim(),
        category,
        pitch: pitch.trim(),
        description: description.trim(),
        project_url: url,
        cover_url: coverUrl.trim() || null,
        audio_url: audioUrl.trim() || null,
        video_url: videoUrl.trim() || null,
        ai_tools: tools.split(",").map((t) => t.trim()).filter(Boolean),
        identity: {
          concept: concept.trim(),
          production: production.trim(),
          graphics: graphics.trim(),
          art_direction: artDirection.trim(),
          testing: testing.trim(),
          pricing,
          ...(pricing === "Payant" && priceAmount.trim() ? { price_amount: priceAmount.trim() } : {}),
        },
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'enregistrer les modifications.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/75 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose} role="dialog" aria-modal="true">
      <div onClick={(e) => e.stopPropagation()} className="animate-scale-in relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/15 dark:bg-slate-900 sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-4 py-3 dark:border-white/10 sm:px-6">
          <h2 data-admin={isAdmin ? "1" : "0"} className="min-w-0 truncate font-display text-lg font-bold text-slate-900 dark:text-white">Modifier « {project.title} »</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={labelCls}>Titre</label><input className={inputCls} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></div>
              <div><label className={labelCls}>Catégorie</label>
                <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
                  {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
            </div>
            <div><label className={labelCls}>Pitch</label><input className={inputCls} value={pitch} maxLength={280} onChange={(e) => setPitch(e.target.value)} /></div>
            <div><label className={labelCls}>Description</label><textarea className={inputCls} rows={4} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3">
              <label className={labelCls}>🎮 Lien vers le jeu / projet (itch.io, téléchargement, jeu en ligne…)</label>
              <input className={inputCls} type="url" placeholder="https://mon-compte.itch.io/mon-jeu" value={projectUrl} onChange={(e) => setProjectUrl(e.target.value)} />
            </div>
            <MediaUrlField kind="image" label="Image de couverture" value={coverUrl} onChange={setCoverUrl} onUploadingChange={setUploading} />
            <MediaUrlField kind="video" label="Vidéo de démo (YouTube, Vimeo ou MP4)" value={videoUrl} onChange={setVideoUrl} onUploadingChange={setUploading} />
            <div><label className={labelCls}>Lien audio (URL)</label><input className={inputCls} placeholder="/demos/... ou https://..." value={audioUrl} onChange={(e) => setAudioUrl(e.target.value)} /></div>
            <div><label className={labelCls}>Outils IA (séparés par des virgules)</label><input className={inputCls} value={tools} onChange={(e) => setTools(e.target.value)} /></div>

            <div className="space-y-3 rounded-2xl border border-violet-500/25 bg-violet-500/[0.04] p-3 sm:p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">Carte d&apos;identité de transparence</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className={labelCls}>Concept</label><input className={inputCls} value={concept} onChange={(e) => setConcept(e.target.value)} /></div>
                <div><label className={labelCls}>Programmation / Production</label><input className={inputCls} value={production} onChange={(e) => setProduction(e.target.value)} /></div>
                <div><label className={labelCls}>Graphismes</label><input className={inputCls} value={graphics} onChange={(e) => setGraphics(e.target.value)} /></div>
                <div><label className={labelCls}>Direction artistique</label><input className={inputCls} value={artDirection} onChange={(e) => setArtDirection(e.target.value)} /></div>
                <div><label className={labelCls}>Tests & équilibrage</label><input className={inputCls} value={testing} onChange={(e) => setTesting(e.target.value)} /></div>
                <div><label className={labelCls}>Prix</label>
                  <div className="flex gap-2">
                    <select className={inputCls} value={pricing} onChange={(e) => setPricing(e.target.value as "Gratuit" | "Payant")}>
                      <option value="Gratuit">Gratuit</option><option value="Payant">Payant</option>
                    </select>
                    {pricing === "Payant" && <input className={inputCls} placeholder="Ex. 4,99 €" value={priceAmount} onChange={(e) => setPriceAmount(e.target.value)} />}
                  </div>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-amber-300/60 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200"><strong>Charte tout public :</strong> aucune grossièreté, aucun contenu sexuel, violent, haineux, homophobe, raciste ou illégal. Toute création et toute modification sont contrôlées avant mise en ligne.</div>
            {!isAdmin && <p className="rounded-xl bg-violet-500/10 px-3.5 py-2.5 text-xs font-medium text-violet-700 dark:text-violet-300">Après modification, ta création repassera en attente de validation avant de réapparaître dans la galerie.</p>}
            {error && <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200/80 px-4 py-3 dark:border-white/10 sm:px-6">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300">Annuler</button>
            <button type="submit" disabled={saving || uploading} className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50">
              <Save className="h-3.5 w-3.5" />{saving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
