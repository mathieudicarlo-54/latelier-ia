"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Link as LinkIcon,
  Lock,
  Music,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import MediaUrlField from "./MediaUrlField";
import {
  CATEGORIES,
  type AppUser,
  type CategoryId,
  type TransparencyIdentity,
} from "@/lib/types";

export interface NewProjectPayload {
  title: string;
  category: CategoryId;
  pitch: string;
  description: string;
  ai_tools: string[];
  creator_name: string;
  project_url: string;
  cover_url: string;
  video_url: string;
  identity: TransparencyIdentity;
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
  const [category, setCategory] = useState<CategoryId>("jeux-video");
  const [pitch, setPitch] = useState("");
  const [description, setDescription] = useState("");
  const [toolsText, setToolsText] = useState("");
  const [creatorName, setCreatorName] = useState(user?.name || "");
  const [projectUrl, setProjectUrl] = useState("");

  // Carte d'identité de transparence (valeurs par défaut intelligentes)
  const [concept, setConcept] = useState("Imaginé par un humain");
  const [production, setProduction] = useState("Générée avec l'IA");
  const [graphics, setGraphics] = useState("Générés avec l'IA");
  const [artDirection, setArtDirection] = useState("Humaine");
  const [testing, setTesting] = useState("Humains");
  const [pricing, setPricing] = useState<"Gratuit" | "Payant">("Gratuit");
  const [priceAmount, setPriceAmount] = useState("");

  const [coverUrl, setCoverUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Keep only the public outline in this tab while the visitor confirms their email.
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem("songevia:outline") || "null");
      if (!draft || typeof draft.title !== "string" || typeof draft.pitch !== "string") return;
      if (CATEGORIES.some(c => c.id === draft.category)) setCategory(draft.category);
      setTitle(draft.title.slice(0,120));
      setPitch(draft.pitch.slice(0,240));
    } catch { /* Storage may be disabled. The form still works in memory. */ }
  }, []);

  const discardOutline = () => {
    try { sessionStorage.removeItem("songevia:outline"); } catch {}
  };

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

    if (!user) {
      try { sessionStorage.setItem("songevia:outline", JSON.stringify({category,title,pitch})); } catch {}
      onRequireAuth();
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
        cover_url: coverUrl.trim(),
        video_url: videoUrl.trim(),
        identity: {
          concept: concept.trim() || "Humain",
          production: production.trim() || "Générée avec l'IA",
          graphics: graphics.trim() || "Générés avec l'IA",
          art_direction: artDirection.trim() || "Humaine",
          testing: testing.trim() || "Humains",
          pricing,
          price_amount: pricing === "Payant" ? priceAmount.trim() : undefined,
        },
        coverFile: null,
        audioFile,
      });
      discardOutline();
      setTitle("");
      setPitch("");
      setDescription("");
      setToolsText("");
      setProjectUrl("");
      setCoverUrl("");
      setVideoUrl("");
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
          {user ? "Jusqu’à 3 créations par jour" : "Commence sans compte"}
        </span>
        <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
          Proposer une création
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {user ? "Vérifie les informations avant l’envoi. Chaque création est relue avant publication."
            : "Choisis une catégorie, un titre et une phrase pour présenter ton idée. Connecte-toi ensuite pour ajouter tes médias et envoyer ta création."}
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
        {/* 8 Categories Selector */}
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
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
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

        <div className={user ? "grid gap-4 sm:grid-cols-2" : ""}>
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

          {user && <div>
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
          </div>}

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

        {!user ? (
          <div className="space-y-3">
            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-3 text-sm font-semibold text-white">
              <Lock className="h-4 w-4" /> Se connecter ou créer un compte gratuit
            </button>
            <p className="text-xs text-slate-600 dark:text-slate-300">Garde cet onglet ouvert pour retrouver ton brouillon après la confirmation par e-mail. Rien n’est publié à cette étape.</p>
            {(title || pitch) && <button type="button" className="text-xs underline" onClick={() => {
              discardOutline(); setTitle(""); setPitch(""); setCategory("jeux-video"); setError(null);
            }}>Effacer le brouillon</button>}
            {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
          </div>
        ) : <>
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

        {/* Carte d'identité de transparence */}
        <div className="space-y-4 rounded-2xl border border-violet-500/25 bg-violet-500/[0.04] p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-violet-500" />
            <h3 className="font-display text-sm font-bold text-slate-800 dark:text-white">
              Carte d&apos;identité de transparence
            </h3>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Concept
              </label>
              <input
                type="text"
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Ex. Imaginé par un père et son fils"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Programmation / Production
              </label>
              <select
                value={production}
                onChange={(e) => setProduction(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              >
                <option value="Générée avec l'IA">Générée avec l&apos;IA</option>
                <option value="Mixte Humain + IA">Mixte Humain + IA</option>
                <option value="Majoritairement humaine + aide IA">Majoritairement humaine + aide IA</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Graphismes / Visuels
              </label>
              <select
                value={graphics}
                onChange={(e) => setGraphics(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              >
                <option value="Générés avec l'IA">Générés avec l&apos;IA</option>
                <option value="Mixte Humain + IA">Mixte Humain + IA</option>
                <option value="Création humaine">Création humaine</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Direction artistique
              </label>
              <select
                value={artDirection}
                onChange={(e) => setArtDirection(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              >
                <option value="Humaine">Humaine</option>
                <option value="Co-dirigée avec l'IA">Co-dirigée avec l&apos;IA</option>
                <option value="Générée par IA">Générée par IA</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Tests & équilibrage
              </label>
              <input
                type="text"
                value={testing}
                onChange={(e) => setTesting(e.target.value)}
                placeholder="Ex. Humains"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Prix
              </label>
              <div className="flex gap-2">
                <select
                  value={pricing}
                  onChange={(e) =>
                    setPricing(e.target.value as "Gratuit" | "Payant")
                  }
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
                >
                  <option value="Gratuit">Gratuit</option>
                  <option value="Payant">Payant</option>
                </select>
                {pricing === "Payant" && (
                  <input
                    type="text"
                    value={priceAmount}
                    onChange={(e) => setPriceAmount(e.target.value)}
                    placeholder="Ex. 4,99 €"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
                  />
                )}
              </div>
            </div>
          </div>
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
              🎮 Lien vers le jeu / projet final
            </label>
            <div className="relative">
              <LinkIcon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="url"
                value={projectUrl}
                onChange={(e) => setProjectUrl(e.target.value)}
                placeholder="https://mon-compte.itch.io/mon-jeu"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Media Uploads */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 grid gap-4 sm:grid-cols-2">
            <MediaUrlField kind="image" label="Image de couverture (16:9)" value={coverUrl} onChange={setCoverUrl} onUploadingChange={setUploading} />
            <MediaUrlField kind="video" label="Vidéo de démo (YouTube, Vimeo ou MP4)" value={videoUrl} onChange={setVideoUrl} onUploadingChange={setUploading} />
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-emerald-500 dark:border-white/15 dark:bg-white/[0.02]">
            <Music className="h-6 w-6 text-emerald-500" />
            <span className="mt-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {audioFile ? audioFile.name : "Extrait audio MP3 (optionnel)"}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">
              Idéal pour la catégorie Musiques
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

        <div className="rounded-xl border border-amber-300/60 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200"><strong>Charte tout public :</strong> aucune grossièreté, aucun contenu sexuel, violent, haineux, homophobe, raciste ou illégal. Toute création et toute modification sont contrôlées avant mise en ligne.</div>

        <button
          type="submit"
          disabled={submitting || uploading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Envoi en cours..." : "Envoyer pour validation"}
        </button>
        </>}
      </form>
    </div>
  );
}
