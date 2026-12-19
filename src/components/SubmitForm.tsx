"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Link as LinkIcon,
  Lock,
  Music,
  Send,
  Sparkles,
} from "lucide-react";
import { CATEGORIES, type AppUser, type CategoryId } from "@/lib/types";

export interface NewProjectPayload {
  title: string;
  category: CategoryId;
  pitch: string;
  description: string;
  ai_tools: string[];
  creator_name: string;
  project_url: string;
  coverFile: File | null;
  audioFile: File | null;
}

interface SubmitFormProps {
  user: AppUser | null;
  onRequireAuth: () => void;
  onSubmitProject: (payload: NewProjectPayload) => Promise<void>;
}

export default function SubmitForm({
  user,
  onRequireAuth,
  onSubmitProject,
}: SubmitFormProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId>("jeux");
  const [pitch, setPitch] = useState("");
  const [description, setDescription] = useState("");
  const [toolsText, setToolsText] = useState("");
  const [creatorName, setCreatorName] = useState(user?.name || "");
  const [projectUrl, setProjectUrl] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200/80 bg-white/85 p-8 text-center shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-300">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
          Connecte-toi pour proposer ta création
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          L&apos;exploration, les votes et les commentaires sont ouverts à tous
          sans compte. Pour publier ton propre jeu, livre, image, musique ou
          appli, crée un compte créateur gratuit en 10 secondes.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
        >
          <Sparkles className="h-4 w-4" />
          Se connecter ou créer un compte
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError("Donne un titre à ta création (2 caractères minimum).");
      return;
    }
    if (pitch.trim().length < 10) {
      setError("Résume ton idée en une phrase d'au moins 10 caractères.");
      return;
    }

    const aiTools = toolsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      await onSubmitProject({
        title: title.trim(),
        category,
        pitch: pitch.trim(),
        description: description.trim(),
        ai_tools: aiTools.length > 0 ? aiTools : ["IA"],
        creator_name: creatorName.trim() || user.name || "Créateur",
        project_url: projectUrl.trim(),
        coverFile,
        audioFile,
      });
      setTitle("");
      setPitch("");
      setDescription("");
      setToolsText("");
      setProjectUrl("");
      setCoverFile(null);
      setAudioFile(null);
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erreur lors de l'envoi. Réessaie dans un instant."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75 sm:p-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-300">
          <Sparkles className="h-3.5 w-3.5" />
          Soumission transparente 100 % IA
        </span>
        <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
          Proposer une création
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Chaque projet est relu rapidement avant publication pour garder une
          vitrine qualitative et inspirante.
        </p>
      </div>

      {submitted && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">
              Merci ! Ta création a bien été envoyée en attente de validation.
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              Elle apparaîtra dans la galerie publique dès qu&apos;elle sera
              validée par l&apos;administrateur.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Category Selector */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Catégorie
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  style={
                    active
                      ? { backgroundColor: c.color, borderColor: c.color }
                      : undefined
                  }
                  className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-all ${
                    active
                      ? "text-white shadow-md"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Titre du projet *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Mon Jeu Spatial 3D"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Nom du créateur affiché
            </label>
            <input
              type="text"
              maxLength={80}
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              placeholder={user.name || "Ton pseudo"}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Pitch de l&apos;idée (1 à 2 phrases) *
          </label>
          <input
            type="text"
            required
            maxLength={240}
            value={pitch}
            onChange={(e) => setPitch(e.target.value)}
            placeholder="Quelle est l'idée originale derrière cette création ?"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Descriptif complet (optionnel)
          </label>
          <textarea
            rows={4}
            maxLength={3000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Raconte comment tu l'as imaginé, comment y jouer/l'écouter, et quel type de retours tu cherches..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Outils IA utilisés (séparés par des virgules)
            </label>
            <input
              type="text"
              value={toolsText}
              onChange={(e) => setToolsText(e.target.value)}
              placeholder="Ex. Grok, Suno, Midjourney, Three.js"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Lien vers le projet final
            </label>
            <div className="relative">
              <LinkIcon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="url"
                value={projectUrl}
                onChange={(e) => setProjectUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Media Uploads */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-violet-500 dark:border-white/15 dark:bg-white/[0.02]">
            <ImagePlus className="h-6 w-6 text-violet-500" />
            <span className="mt-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {coverFile ? coverFile.name : "Image de couverture (16:9)"}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">
              PNG, JPG ou WebP
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
            />
          </label>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-emerald-500 dark:border-white/15 dark:bg-white/[0.02]">
            <Music className="h-6 w-6 text-emerald-500" />
            <span className="mt-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {audioFile ? audioFile.name : "Extrait audio MP3 (optionnel)"}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">
              Idéal pour la catégorie Musique
            </span>
            <input
              type="file"
              accept="audio/mpeg,audio/mp3,audio/*"
              className="hidden"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {error && (
          <p className="rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Envoi en cours..." : "Envoyer pour validation"}
        </button>
      </form>
    </div>
  );
}
