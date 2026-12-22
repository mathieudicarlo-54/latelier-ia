"use client";
import { useModalView } from "./AudienceTracker";
import { COMMENT_CHARTER, checkContentCharter, friendlyCommentError } from "@/lib/moderation";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ExternalLink,
  Flag,
  Pencil,
  Trash2,
  MessageCircle,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import {
  CATEGORY_MAP,
  type CommentItem,
  type Project,
  type VoteType,
} from "@/lib/types";
import { getProjectCtaLabel } from "@/lib/format";
import ProjectCover from "./ProjectCover";
import AudioPlayer from "./AudioPlayer";
import VideoPlayer from "./VideoPlayer";
import TransparencyCard from "./TransparencyCard";
import VotePanel from "./VotePanel";
import ReportModal from "./ReportModal";
import CommentDeleteButton from "./CommentDeleteButton";

interface ProjectModalProps {
  canManage?: boolean;
  canModerateComments?: boolean;
  onDeleteComment?: (commentId: string) => Promise<void>;
  totalComments?: number;
  hasMoreComments?: boolean;
  onLoadMoreComments?: () => Promise<void> | void;
  onEdit?: () => void;
  onDelete?: (projectId: string) => Promise<void>;
  project: Project;
  comments: CommentItem[];
  votedKeys: string[];
  defaultAuthorName?: string;
  onClose: () => void;
  onCastVote: (projectId: string, voteType: VoteType) => void;
  onAddComment: (
    projectId: string,
    authorName: string,
    content: string
  ) => Promise<void>;
  onSubmitReport: (
    projectId: string,
    reason: string,
    details: string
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
  votedKeys,
  defaultAuthorName = "",
  onClose,
  onCastVote,
  onAddComment,
  onSubmitReport,
  canManage = false,
  canModerateComments = false,
  onDeleteComment,
  totalComments,
  hasMoreComments = false,
  onLoadMoreComments,
  onEdit,
  onDelete,
}: ProjectModalProps) {
  useModalView(project.slug);
  const cat = CATEGORY_MAP[project.category];
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [content, setContent] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const handleDelete = async () => {
    if (!onDelete) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      await onDelete(project.id);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Impossible de supprimer cette création.");
      setDeleting(false);
    }
  };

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
    if (honeypot.trim().length > 0) {
      setContent("");
      setFeedback("Merci pour ton retour !");
      return;
    }

    const trimmed = content.trim();
    if (trimmed.length < 2) {
      setFeedbackIsError(true);
      setFeedback("Écris au moins quelques mots pour aider le créateur.");
      return;
    }

    const charterCheck = checkContentCharter(authorName + "\n" + trimmed);
    if (!charterCheck.ok) {
      setFeedbackIsError(true);
      setFeedback(charterCheck.reason ?? null);
      return;
    }

    setSubmitting(true);
    setFeedbackIsError(false);
    setFeedback(null);
    try {
      await onAddComment(project.id, authorName.trim() || "Invité", trimmed);
      setContent("");
      setFeedbackIsError(false);
      setFeedback("Ton avis a bien été publié !");
    } catch (err) {
      setFeedbackIsError(true);
      setFeedback(friendlyCommentError(err instanceof Error ? err.message : null));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#080716]/75 p-3 backdrop-blur-md sm:p-6"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-project-title"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="animate-scale-in relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/15 dark:bg-[#13112B]"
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
          <div className="relative aspect-video w-full overflow-hidden bg-[#080716]">
            <ProjectCover
              title={project.title}
              category={project.category}
              coverUrl={project.cover_url}
              coverVariant={project.cover_variant}
            />
            <div className="pointer-events-none absolute z-20 inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />

            <div className="absolute z-20 bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  style={{ backgroundColor: cat.color }}
                  className="rounded-full px-3 py-1 text-xs font-semibold text-white shadow-sm"
                >
                  {cat.label}
                </span>
                {project.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-slate-950">
                    <Sparkles className="h-3.5 w-3.5" />
                    Sélection de la semaine
                  </span>
                )}
              </div>

              <Link
                href={`/creation/${project.slug}`}
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/80"
              >
                <span>Ouvrir la page dédiée</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Body */}
          <div className="space-y-6 p-5 sm:p-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2
                  id="modal-project-title"
                  className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl"
                >
                  {project.title}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Proposé par{" "}
                  <Link
                    href={`/createur/${project.creator_slug || "stralyko"}`}
                    className="font-semibold text-violet-600 hover:underline dark:text-violet-300"
                  >
                    {project.creator_name}
                  </Link>{" "}
                  · {formatDateFr(project.created_at)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {project.project_url ? (
                  <a
                    href={project.project_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ backgroundColor: cat.color }}
                    className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-md transition hover:brightness-110 sm:text-sm"
                  >
                    <span>{getProjectCtaLabel(project)}</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                    Lien bientôt disponible
                  </span>
                )}

{canManage && onEdit && (
                  <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300">
                    <Pencil className="h-3.5 w-3.5" /><span>Modifier</span>
                  </button>
                )}
                {canManage && onDelete && (confirmDelete ? (
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <button type="button" disabled={deleting} onClick={handleDelete} className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50">
                      <Trash2 className="h-3.5 w-3.5" /><span>{deleting ? "Suppression..." : "Confirmer la suppression"}</span>
                    </button>
                    <button type="button" disabled={deleting} onClick={() => setConfirmDelete(false)} className="rounded-full border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-500 dark:border-white/15 dark:text-slate-400">Annuler</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300">
                    <Trash2 className="h-3.5 w-3.5" /><span>Supprimer</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-2 text-xs font-medium text-slate-500 transition hover:border-rose-400 hover:text-rose-500 dark:border-white/15 dark:text-slate-400"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Signaler</span>
                </button>
              </div>
              {deleteError && (
                <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">{deleteError}</p>
              )}
            </div>

            {project.video_url && (
              <div className="space-y-2">
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Démo vidéo</h3>
                <VideoPlayer url={project.video_url} title={project.title} />
              </div>
            )}

            {project.audio_url && (
              <AudioPlayer src={project.audio_url} accentColor={cat.color} />
            )}

            {/* Pitch & Description */}
            <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <p className="text-base font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                {project.pitch}
              </p>
              {project.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {project.description}
                </p>
              )}
              {project.ai_tools.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {project.ai_tools.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Carte d'identité de transparence */}
            <TransparencyCard project={project} />

            {/* Multi-criteria Vote Panel + Je veux voir la suite */}
            <VotePanel
              project={project}
              votedKeys={votedKeys}
              onCastVote={onCastVote}
            />

            {/* Guest Comments Section */}
            <div className="border-t border-slate-200/80 pt-6 dark:border-white/10">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                  <MessageCircle className="h-5 w-5" style={{ color: cat.color }} />
                  <span>Avis & retours humains ({Math.max(totalComments ?? 0, comments.length)})</span>
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Mode invité ouvert
                </span>
              </div>

              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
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
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-[#080716]/60 dark:text-white"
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
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-[#080716]/60 dark:text-white"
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

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {COMMENT_CHARTER}
                </p>
                {feedback && (
                  <p className={feedbackIsError ? "text-xs font-medium text-red-600 dark:text-red-400" : "text-xs font-medium text-emerald-600 dark:text-emerald-400"}>
                    {feedback}
                  </p>
                )}
              </form>

              <div className="mt-5 space-y-3">
                {comments.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
                    Aucun avis pour l&apos;instant — sois le premier humain à
                    encourager ce créateur !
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
                        <span className="inline-flex items-center gap-2 text-slate-400">
                          {formatDateFr(c.created_at)}
                          {canModerateComments && onDeleteComment && (
                            <CommentDeleteButton onDelete={() => onDeleteComment!(c.id)} />
                          )}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {c.content}
                      </p>
                    </div>
                  ))
                )}
                {hasMoreComments && onLoadMoreComments && (
                  <button
                    type="button"
                    onClick={() => void onLoadMoreComments()}
                    className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    Afficher plus de commentaires
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {reportOpen && (
        <ReportModal
          projectId={project.id}
          projectTitle={project.title}
          onClose={() => setReportOpen(false)}
          onSubmitReport={onSubmitReport}
        />
      )}
    </>
  );
}
