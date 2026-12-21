"use client";
import { checkContentCharter, friendlyCommentError } from "@/lib/moderation";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Trash2,
  ArrowLeft,
  ExternalLink,
  Flag,
  Pencil,
  MessageCircle,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import {
  CATEGORY_MAP,
  type CommentItem,
  type Project,
  type VoteType,
} from "@/lib/types";
import { getSupabaseClient } from "@/lib/supabase";
import {
  isVoteConfirmed,
  applyVoteResult,
  toggleKey,
  type VoteToggleResult,
  loadVotedKeys,
  makeVoteKey,
  saveVotedKeys,
  VOTE_ERROR_MESSAGE,
} from "@/lib/votes";
import { getProjectCtaLabel } from "@/lib/format";
import ProjectCover from "./ProjectCover";
import AudioPlayer from "./AudioPlayer";
import TransparencyCard from "./TransparencyCard";
import VotePanel from "./VotePanel";
import ReportModal from "./ReportModal";
import VideoPlayer from "./VideoPlayer";
import EditProjectModal from "./EditProjectModal";
import CommentDeleteButton from "./CommentDeleteButton";

const COMMENTS_PAGE_SIZE = 20;

interface CreationDetailClientProps {
  initialProject: Project;
  initialComments: CommentItem[];
  initialTotalComments?: number;
}

function formatDateFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function CreationDetailClient({
  initialProject,
  initialComments,
  initialTotalComments,
}: CreationDetailClientProps) {
  const [project, setProject] = useState<Project>(initialProject);
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [totalComments, setTotalComments] = useState<number>(
    Math.max(initialTotalComments ?? 0, initialComments.length)
  );
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [votedKeys, setVotedKeys] = useState<string[]>([]);
  const [voteNotice, setVoteNotice] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState("");
  const [content, setContent] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isBanned, setIsBanned] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const router = useRouter();
  const canManage = isAdmin || Boolean(currentUserId && project.creator_id && project.creator_id === currentUserId);
  const canModerateComments = isAdmin || Boolean(currentUserId && project.creator_id && project.creator_id === currentUserId);

  const handleDeleteComment = async (commentId: string) => {
    const supabase = getSupabaseClient();
    if (supabase && !commentId.startsWith("local-")) {
      const { data, error } = await supabase.from("comments").delete().eq("id", commentId).select("id");
      if (error) throw new Error(error.message);
      if (!data || data.length === 0) throw new Error("Suppression refusée (droits insuffisants).");
    }
    setComments((prev) => prev.filter((x) => x.id !== commentId));
  };
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const cat = CATEGORY_MAP[project.category];

  useEffect(() => {
    setVotedKeys(loadVotedKeys());
  }, []);

  // Vérifie côté client si l'utilisateur connecté est admin (profiles.role === 'admin')
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    let cancelled = false;
    const check = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        if (!cancelled) { setIsAdmin(false); setCurrentUserId(null); setIsBanned(false); }
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, banned")
        .eq("id", data.user.id)
        .maybeSingle();
      if (!cancelled) { setIsAdmin(profile?.role === "admin"); setCurrentUserId(data.user.id); setIsBanned(profile?.banned === true); }
    };
    check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      check();
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleSaveEdit = async (projectId: string, updates: Partial<Project>) => {
    const supabase = getSupabaseClient();
    const payload: Partial<Project> = { ...updates };
    if (!isAdmin) { delete payload.status; delete payload.featured; }
    if (supabase) {
      const { data, error } = await supabase.from("projects").update(payload).eq("id", projectId).select("*").maybeSingle();
      if (error) throw new Error(error.message);
      if (data) Object.assign(payload, data as Partial<Project>);
    }
    if (!isAdmin) { payload.status = "pending" as Project["status"]; payload.featured = false; }
    setProject((prev) => ({ ...prev, ...payload }));
    const msg = isAdmin ? "Fiche mise à jour." : "Modification enregistrée ! Ta création repasse en attente de validation avant de réapparaître dans la galerie.";
    setSaveNotice(msg);
    window.setTimeout(() => setSaveNotice((c) => (c === msg ? null : c)), isAdmin ? 3500 : 8000);
  };

  const handleDelete = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.from("projects").delete().eq("id", project.id).select("id");
        if (error) throw new Error(error.message);
        if (!data || data.length === 0) throw new Error("Suppression refusée : tu ne peux supprimer que tes propres créations.");
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Impossible de supprimer cette création.");
      setDeleting(false);
    }
  };

  const voteInFlight = useRef<Set<string>>(new Set());

  const handleCastVote = async (projectId: string, voteType: VoteType) => {
    const key = makeVoteKey(projectId, voteType);
    if (voteInFlight.current.has(key)) return;
    voteInFlight.current.add(key);
    setVoteNotice(null);
    setVoteError(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token) {
          headers.Authorization = "Bearer " + data.session.access_token;
        }
      }

      const res = await fetch("/api/vote", {
        method: "POST",
        headers,
        body: JSON.stringify({ projectId, voteType }),
      });

      if (!isVoteConfirmed(res.status)) {
        setVoteError(VOTE_ERROR_MESSAGE);
        return;
      }
      const payload = (await res.json()) as VoteToggleResult;
      const voted = payload.voted === true;

      setProject((prev) => applyVoteResult(prev, voteType, payload));
      setVotedKeys((prev) => {
        const next = toggleKey(prev, key, voted);
        saveVotedKeys(next);
        return next;
      });
    } catch {
      setVoteError(VOTE_ERROR_MESSAGE);
    } finally {
      voteInFlight.current.delete(key);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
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

    if (isBanned) {
      setFeedbackIsError(true);
      setFeedback("Ton compte a été bloqué par la modération.");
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
      const supabase = getSupabaseClient();
      const finalAuthor = authorName.trim() || "Invité";
      if (supabase) {
        const { data, error } = await supabase
          .from("comments")
          .insert({
            project_id: project.id,
            author_name: finalAuthor,
            content: trimmed,
            ...(currentUserId ? { user_id: currentUserId } : {}),
          })
          .select()
          .single();
        if (error) throw new Error(error.message);
        if (data) {
          setComments((prev) => [data as CommentItem, ...prev]);
          setTotalComments((prev) => prev + 1);
        }
      } else {
        setComments((prev) => [
          {
            id: `local-${Date.now()}`,
            project_id: project.id,
            author_name: finalAuthor,
            content: trimmed,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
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

  const handleSubmitReport = async (
    projectId: string,
    reason: string,
    details: string
  ) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from("reports").insert({
        project_id: projectId,
        reason,
        details,
      });
      if (error) throw new Error(error.message);
    }
  };

  const hasMoreComments = comments.length < totalComments;

  const handleLoadMoreComments = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || loadingMoreComments) return;
    setLoadingMoreComments(true);
    try {
      const offset = comments.length;
      const { data, count } = await supabase
        .from("comments")
        .select("*", { count: "exact" })
        .eq("project_id", project.id)
        .order("created_at", { ascending: false })
        .range(offset, offset + COMMENTS_PAGE_SIZE - 1);
      const rows = (data as CommentItem[]) || [];
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...rows.filter((c) => !seen.has(c.id))];
      });
      if (typeof count === "number") {
        setTotalComments(count);
      }
    } finally {
      setLoadingMoreComments(false);
    }
  };

  return (
    <div className="min-h-screen max-w-full overflow-x-clip bg-[#F8F7FC] text-[#14112E] dark:bg-[#080716] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#080716]/85">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-700 transition hover:text-violet-600 dark:text-slate-200 dark:hover:text-violet-300"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">Retour à SONGEVIA</span>
          </Link>

          <Link
            href={`/createur/${project.creator_slug || "stralyko"}`}
            className="shrink-0 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
          >
            Profil {project.creator_name}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl dark:border-indigo-400/15 dark:bg-[#13112B]/85">
          <div className="relative aspect-video w-full overflow-hidden bg-[#080716]">
            <ProjectCover
              title={project.title}
              category={project.category}
              coverUrl={project.cover_url}
              coverVariant={project.cover_variant}
            />
            <div className="pointer-events-none absolute z-20 inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#080716]/90 via-[#080716]/35 to-transparent" />
            <div className="absolute z-20 bottom-4 left-4 right-4 flex flex-wrap items-center gap-2">
              <span
                style={{ backgroundColor: cat.color }}
                className="rounded-full px-3 py-1 text-xs font-semibold text-white"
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
          </div>

          <div className="space-y-6 p-4 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h1 className="break-words font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
                  {project.title}
                </h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  Par{" "}
                  <Link
                    href={`/createur/${project.creator_slug || "stralyko"}`}
                    className="font-semibold text-violet-600 hover:underline dark:text-violet-300"
                  >
                    {project.creator_name}
                  </Link>{" "}
                  · Publié le {formatDateFr(project.created_at)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {project.project_url ? (
                  <a
                    href={project.project_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ backgroundColor: cat.color }}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
                  >
                    <span>{getProjectCtaLabel(project)}</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                    Lien bientôt disponible
                  </span>
                )}
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-500/10 px-3.5 py-2.5 text-xs font-semibold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Modifier</span>
                  </button>
                )}
{canManage && (confirmDelete ? (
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-500 hover:border-rose-400 hover:text-rose-500 dark:border-white/15 dark:text-slate-400"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Signaler</span>
                </button>
              </div>
            </div>

            {deleteError && (
              <p className="rounded-xl bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">{deleteError}</p>
            )}
            {saveNotice && (
              <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                {saveNotice}
              </p>
            )}

            {project.video_url && (
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Démo vidéo</h2>
                <VideoPlayer url={project.video_url} title={project.title} />
              </section>
            )}

            {project.audio_url && (
              <AudioPlayer src={project.audio_url} accentColor={cat.color} />
            )}

            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5">
              <p className="text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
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

            <TransparencyCard project={project} />

            <VotePanel
              project={project}
              votedKeys={votedKeys}
              onCastVote={handleCastVote}
              errorMessage={voteError}
            />

            {voteNotice && (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                {voteNotice}
              </p>
            )}

            {/* Guest Comments */}
            <div className="border-t border-slate-200/80 pt-6 dark:border-white/10">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                <MessageCircle className="h-5 w-5" style={{ color: cat.color }} />
                <span>Avis & retours humains ({Math.max(totalComments, comments.length)})</span>
              </h2>

              <form onSubmit={handleSubmitComment} className="mt-4 space-y-3">
                <div className="hidden" aria-hidden="true">
                  <input
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    maxLength={50}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Pseudo (optionnel — Invité)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-[#080716]/60 dark:text-white"
                  />
                  <div className="flex gap-2 sm:col-span-2">
                    <input
                      type="text"
                      maxLength={800}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Partage ton retour humain avec le créateur..."
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-[#080716]/60 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{ backgroundColor: cat.color }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      <span className="hidden sm:inline">Publier</span>
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Charte tout public : les commentaires grossiers, sexuels, haineux ou violents sont bloqués automatiquement.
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
                          {canModerateComments && true && (
                            <CommentDeleteButton onDelete={() => handleDeleteComment(c.id)} />
                          )}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {c.content}
                      </p>
                    </div>
                  ))
                )}
                {hasMoreComments && (
                  <button
                    type="button"
                    disabled={loadingMoreComments}
                    onClick={() => void handleLoadMoreComments()}
                    className="w-full rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    {loadingMoreComments
                      ? "Chargement des commentaires..."
                      : `Afficher plus de commentaires (${totalComments - comments.length} restants)`}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {editOpen && (
        <EditProjectModal
          project={project}
          onClose={() => setEditOpen(false)}
          onSave={handleSaveEdit}
          isAdmin={isAdmin}
        />
      )}

      {reportOpen && (
        <ReportModal
          projectId={project.id}
          projectTitle={project.title}
          onClose={() => setReportOpen(false)}
          onSubmitReport={handleSubmitReport}
        />
      )}
    </div>
  );
}
