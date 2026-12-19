"use client";

import { useEffect, useState } from "react";
import {
  ArrowUp,
  ExternalLink,
  MessageCircle,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { CATEGORY_MAP, type CommentItem, type Project } from "@/lib/types";
import ProjectCover from "./ProjectCover";
import AudioPlayer from "./AudioPlayer";

interface ProjectModalProps {
  project: Project;
  comments: CommentItem[];
  hasVoted: boolean;
  defaultAuthorName?: string;
  onClose: () => void;
  onVote: (projectId: string) => void;
  onAddComment: (
    projectId: string,
    authorName: string,
    content: string
  ) => Promise<void>;
}

function formatDateFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function ProjectModal({
  project,
  comments,
  hasVoted,
  defaultAuthorName = "",
  onClose,
  onVote,
  onAddComment,
}: ProjectModalProps) {
  const cat = CATEGORY_MAP[project.category];
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [content, setContent] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Anti-spam honeypot: silently ignore bots that fill the hidden field
    if (honeypot.trim().length > 0) {
      setContent("");
      setFeedback("Merci pour ton retour !");
      return;
    }

    const trimmed = content.trim();
    if (trimmed.length < 2) {
      setFeedback("Écris au moins quelques mots pour aider le créateur.");
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await onAddComment(
        project.id,
        authorName.trim() || "Invité",
        trimmed
      );
      setContent("");
      setFeedback("Ton avis a bien été publié !");
    } catch {
      setFeedback("Impossible d'envoyer le commentaire pour le moment.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-scale-in relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/15 dark:bg-slate-900"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la fiche"
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition-transform hover:scale-105 hover:bg-black/75"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Cover Header */}
        <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
          <ProjectCover
            title={project.title}
            category={project.category}
            coverUrl={project.cover_url}
            coverVariant={project.cover_variant}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />

          <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center gap-2">
            <span
              style={{ backgroundColor: cat.color }}
              className="rounded-full px-3 py-1 text-xs font-semibold text-white shadow-sm"
            >
              {cat.label}
            </span>
            {project.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-slate-950">
                <Sparkles className="h-3.5 w-3.5" />
                Coup de cœur
              </span>
            )}
            {project.is_example && (
              <span className="rounded-full border border-white/25 bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                Exemple
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2
                id="modal-project-title"
                className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl"
              >
                {project.title}
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Proposé par{" "}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {project.creator_name}
                </span>{" "}
                · {formatDateFr(project.created_at)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onVote(project.id)}
              style={
                hasVoted
                  ? {
                      backgroundColor: cat.softBg,
                      borderColor: cat.color,
                      color: cat.color,
                    }
                  : undefined
              }
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all active:scale-95 ${
                hasVoted
                  ? ""
                  : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
              }`}
            >
              <ArrowUp className="h-4 w-4" />
              <span>Bonne idée</span>
              <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs tabular-nums dark:bg-white/10">
                {project.votes}
              </span>
            </button>
          </div>

          {/* Audio Player if music/audio */}
          {project.audio_url && (
            <div className="mt-5">
              <AudioPlayer src={project.audio_url} accentColor={cat.color} />
            </div>
          )}

          {/* Idea Pitch & Full Description */}
          <div className="mt-5 space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <p className="text-base font-medium leading-relaxed text-slate-800 dark:text-slate-100">
              {project.pitch}
            </p>
            {project.description && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {project.description}
              </p>
            )}
          </div>

          {/* AI Tools & Primary External CTA */}
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Outils IA utilisés
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {project.ai_tools.length > 0 ? (
                  project.ai_tools.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                    >
                      {tool}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Non précisé</span>
                )}
              </div>
            </div>

            {project.project_url && (
              <a
                href={project.project_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ backgroundColor: cat.color }}
                className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg transition-transform duration-200 hover:scale-[1.02] hover:brightness-110 active:scale-[0.98]"
              >
                <span>Voir le projet final</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>

          {/* Guest Comments Section */}
          <div className="mt-8 border-t border-slate-200/80 pt-6 dark:border-white/10">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                <MessageCircle className="h-5 w-5" style={{ color: cat.color }} />
                <span>Avis & retours humains ({comments.length})</span>
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Mode invité ouvert
              </span>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {/* Hidden honeypot anti-spam field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website_hp">Site web</label>
                <input
                  id="website_hp"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <input
                    type="text"
                    maxLength={50}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Pseudo (optionnel — Invité)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={800}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Donne ton avis constructif sur l'idée, le rendu, ce qui t'a plu..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{ backgroundColor: cat.color }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      <span className="hidden sm:inline">Publier</span>
                    </button>
                  </div>
                </div>
              </div>

              {feedback && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {feedback}
                </p>
              )}
            </form>

            {/* Comments List */}
            <div className="mt-5 space-y-3">
              {comments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
                  Sois le premier à donner un retour humain sur cette création !
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        {c.author_name || "Invité"}
                      </span>
                      <span className="text-slate-400">
                        {formatDateFr(c.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {c.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
