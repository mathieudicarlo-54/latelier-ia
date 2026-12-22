"use client";
import AudiencePanel from "./AudiencePanel";

import { useState } from "react";
import { Ban, Check, Clock, Flag, MessageSquare, Pencil, Search, ShieldCheck, Sparkles, Trash2, UserCheck, X } from "lucide-react";
import { useMemo } from "react";
import {
  CATEGORY_MAP,
  type Project,
  type ProjectStatus,
  type ReportItem,
  type CommentItem,
  type AdminProfile,
  type PrivacyRequestItem,
  type StorageCleanupItem,
} from "@/lib/types";
import ProjectCover from "./ProjectCover";
import EditProjectModal from "./EditProjectModal";

interface AdminPanelProps {
  projects: Project[];
  reports: ReportItem[];
  onModerate: (
    projectId: string,
    updates: { status?: ProjectStatus; featured?: boolean }
  ) => Promise<void>;
  onResolveReport: (reportId: string) => Promise<void>;
  onUpdateProject: (projectId: string, updates: Partial<Project>) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  comments: CommentItem[];
  profiles: AdminProfile[];
  onDeleteComment: (commentId: string) => Promise<void>;
  onToggleBanUser: (userId: string, nextBanned: boolean) => Promise<void>;
  privacyRequests?: PrivacyRequestItem[];
  onResolvePrivacyRequest?: (requestId: string) => Promise<void>;
  storageCleanupQueue?: StorageCleanupItem[];
  onResolveStorageCleanup?: (itemId: string) => Promise<void>;
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return iso;
  }
}

export default function AdminPanel({
  projects,
  reports,
  onModerate,
  onResolveReport,
  onUpdateProject,
  onDeleteProject,
  comments,
  profiles,
  onDeleteComment,
  onToggleBanUser,
  privacyRequests = [],
  onResolvePrivacyRequest,
  storageCleanupQueue = [],
  onResolveStorageCleanup,
}: AdminPanelProps) {
  const [commentQuery, setCommentQuery] = useState("");
  const [commentLimit, setCommentLimit] = useState(30);
  const [confirmCommentId, setConfirmCommentId] = useState<string | null>(null);
  const [confirmBanId, setConfirmBanId] = useState<string | null>(null);
  const [modBusy, setModBusy] = useState<string | null>(null);
  const [modError, setModError] = useState<string | null>(null);

  const profileMap = useMemo(() => {
    const m: Record<string, AdminProfile> = {};
    for (const p of profiles) m[p.id] = p;
    return m;
  }, [profiles]);
  const projectMap = useMemo(() => {
    const m: Record<string, Project> = {};
    for (const p of projects) m[p.id] = p;
    return m;
  }, [projects]);
  const bannedProfiles = profiles.filter((p) => p.banned);

  const filteredComments = useMemo(() => {
    const q = commentQuery.trim().toLowerCase();
    const sorted = [...comments].sort((a, b) => b.created_at.localeCompare(a.created_at));
    if (!q) return sorted;
    return sorted.filter((c) => {
      const prof = c.user_id ? profileMap[c.user_id] : undefined;
      const proj = projectMap[c.project_id];
      return [c.content, c.author_name, prof?.display_name ?? "", proj?.title ?? ""].some((v) => v.toLowerCase().includes(q));
    });
  }, [comments, commentQuery, profileMap, projectMap]);

  const runDeleteComment = async (id: string) => {
    setModBusy(id);
    setModError(null);
    try {
      await onDeleteComment(id);
      setConfirmCommentId(null);
    } catch (err) {
      setModError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setModBusy(null);
    }
  };

  const runToggleBan = async (userId: string, next: boolean) => {
    setModBusy(userId);
    setModError(null);
    try {
      await onToggleBanUser(userId, next);
      setConfirmBanId(null);
    } catch (err) {
      setModError(err instanceof Error ? err.message : "Action impossible.");
    } finally {
      setModBusy(null);
    }
  };
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const runDelete = async (id: string) => {
    setBusyId(id);
    setActionError(null);
    try {
      await onDeleteProject(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setBusyId(null);
    }
  };

  const [filter, setFilter] = useState<ProjectStatus | "reports">("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingCount = projects.filter((p) => p.status === "pending").length;
  const approvedCount = projects.filter((p) => p.status === "approved").length;
  const rejectedCount = projects.filter((p) => p.status === "rejected").length;
  const openReports = reports.filter((r) => r.status === "open");

  const filtered =
    filter === "reports" ? [] : projects.filter((p) => p.status === filter);

  const runAction = async (
    id: string,
    updates: { status?: ProjectStatus; featured?: boolean }
  ) => {
    setBusyId(id);
    try {
      await onModerate(id, updates);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <AudiencePanel projects={projects} />
      <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white/85 p-6 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Espace de validation Admin
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Modération & signalements
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Publie, mets en Sélection de la semaine, refuse ou traite les
            signalements en un clic.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "pending", label: `En attente (${pendingCount})` },
              { id: "approved", label: `Publiés (${approvedCount})` },
              { id: "rejected", label: `Refusés (${rejectedCount})` },
              { id: "reports", label: `Signalements (${openReports.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filter === "reports" ? (
        openReports.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 p-10 text-center dark:border-white/15">
            <Flag className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
              Aucun signalement ouvert pour le moment.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {openReports.map((r) => {
              const target = projects.find((p) => p.id === r.project_id);
              return (
                <div
                  key={r.id}
                  className="flex flex-col gap-3 rounded-2xl border border-rose-500/25 bg-white/90 p-4 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      {r.reason}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                      {target?.title || r.project_title || r.project_id}
                    </h3>
                    {r.details && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {r.details}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onResolveReport(r.id)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Marquer comme traité
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 p-10 text-center dark:border-white/15">
          <Clock className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
            Aucune création dans cet onglet pour le moment.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => {
            const cat = CATEGORY_MAP[p.category];
            const isBusy = busyId === p.id;
            return (
              <div
                key={p.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white/85 p-4 shadow-sm dark:border-white/10 dark:bg-slate-900/75 sm:flex-row sm:items-center"
              >
                <div className="aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-slate-950 sm:w-44">
                  <ProjectCover
                    title={p.title}
                    category={p.category}
                    coverUrl={p.cover_url}
                    coverVariant={p.cover_variant}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      style={{ backgroundColor: cat.color }}
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    >
                      {cat.label}
                    </span>
                    {p.featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950">
                        <Sparkles className="h-3 w-3" />
                        Sélection
                      </span>
                    )}
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      par {p.creator_name}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {p.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {p.pitch}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
                  {p.status !== "approved" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runAction(p.id, { status: "approved" })}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Publier
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      runAction(p.id, {
                        status: "approved",
                        featured: !p.featured,
                      })
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                      p.featured
                        ? "border-amber-400 bg-amber-400/20 text-amber-600 dark:text-amber-300"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {p.featured ? "Retirer Sélection" : "Sélection semaine"}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setEditingProject(p)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-500/20 disabled:opacity-50 dark:text-violet-300"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                  </button>

                  {p.status !== "rejected" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(p.id, {
                          status: "rejected",
                          featured: false,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                      Refuser
                    </button>
                  )}

                  {confirmDeleteId === p.id ? (
                    <div className="flex w-full flex-wrap gap-2 sm:flex-col">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runDelete(p.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {isBusy ? "Suppression..." : "Confirmer la suppression"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(p.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Supprimer
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {actionError && (
        <p role="alert" className="mt-4 rounded-xl bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">{actionError}</p>
      )}


      {/* Commentaires récents & profils */}
      <section className="mt-10 rounded-3xl border border-slate-200/80 bg-white/85 p-5 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
            <MessageSquare className="h-5 w-5 text-violet-500" />
            Commentaires récents & profils ({comments.length})
          </h3>
          <label className="relative block sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={commentQuery}
              onChange={(e) => setCommentQuery(e.target.value)}
              placeholder="Rechercher (texte, pseudo, création)"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-violet-400 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
            />
          </label>
        </div>

        {/* Comptes bloqués */}
        <div className="mt-4 rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <Ban className="h-3.5 w-3.5" />
            Comptes bloqués ({bannedProfiles.length})
          </p>
          {bannedProfiles.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Aucun compte bloqué.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {bannedProfiles.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2 dark:bg-slate-900/60">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{p.display_name}</span>
                  <button
                    type="button"
                    disabled={modBusy === p.id}
                    onClick={() => runToggleBan(p.id, false)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <UserCheck className="h-3 w-3" />
                    {modBusy === p.id ? "..." : "Débloquer"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {modError && (
          <p role="alert" className="mt-3 rounded-xl bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">{modError}</p>
        )}

        {filteredComments.length === 0 ? (
          <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">Aucun commentaire.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {filteredComments.slice(0, commentLimit).map((c) => {
              const proj = projectMap[c.project_id];
              const prof = c.user_id ? profileMap[c.user_id] : undefined;
              const canBan = Boolean(c.user_id && prof && prof.role !== "admin");
              return (
                <li key={c.id} className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 dark:border-white/10 dark:bg-slate-900/70">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {proj ? (
                      <a href={"/creation/" + proj.slug} className="font-semibold text-violet-600 hover:underline dark:text-violet-300">
                        {proj.title}
                      </a>
                    ) : (
                      <span className="font-semibold text-slate-400">Création supprimée</span>
                    )}
                    <span className="text-slate-400">· {formatDate(c.created_at)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700 dark:text-slate-200">{c.content}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{c.author_name}</span>
                    {c.user_id ? (
                      <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                        Compte : {prof?.display_name ?? "inconnu"}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-500/10 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">Invité</span>
                    )}
                    {prof?.role === "admin" && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">Admin</span>
                    )}
                    {prof?.banned && (
                      <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">Bloqué</span>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {confirmCommentId === c.id ? (
                      <>
                        <button type="button" disabled={modBusy === c.id} onClick={() => runDeleteComment(c.id)} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50">
                          <Trash2 className="h-3 w-3" />{modBusy === c.id ? "Suppression..." : "Confirmer"}
                        </button>
                        <button type="button" onClick={() => setConfirmCommentId(null)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300">Annuler</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setConfirmCommentId(c.id)} className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400">
                        <Trash2 className="h-3 w-3" />Supprimer
                      </button>
                    )}
                    {canBan && prof && (
                      prof.banned ? (
                        <button type="button" disabled={modBusy === prof.id} onClick={() => runToggleBan(prof.id, false)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">
                          <UserCheck className="h-3 w-3" />Débloquer
                        </button>
                      ) : confirmBanId === c.id ? (
                        <>
                          <button type="button" disabled={modBusy === prof.id} onClick={() => runToggleBan(prof.id, true)} className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50">
                            <Ban className="h-3 w-3" />{modBusy === prof.id ? "..." : "Confirmer le blocage"}
                          </button>
                          <button type="button" onClick={() => setConfirmBanId(null)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300">Annuler</button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setConfirmBanId(c.id)} className="inline-flex items-center gap-1 rounded-lg border border-rose-600/50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/10 dark:text-rose-400">
                          <Ban className="h-3 w-3" />Bloquer le profil
                        </button>
                      )
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {filteredComments.length > commentLimit && (
          <div className="mt-4 text-center">
            <button type="button" onClick={() => setCommentLimit((n) => n + 30)} className="rounded-full border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/15 dark:text-slate-300">
              Voir plus de commentaires
            </button>
          </div>
        )}
      </section>

      {privacyRequests.length > 0 && (
        <section className="rounded-3xl border border-emerald-500/25 bg-white/85 p-5 dark:border-emerald-400/25 dark:bg-slate-900/75 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Demandes RGPD ({privacyRequests.filter((r) => r.status === "open").length} en attente)
            </h3>
          </div>
          <ul className="space-y-3">
            {privacyRequests.map((req) => (
              <li
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:flex-row sm:items-start"
              >
                <div className="min-w-0 space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold uppercase text-emerald-700 dark:text-emerald-300">
                      {req.request_type}
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {req.reply_email}
                    </span>
                    <span className="text-slate-400">{formatDate(req.created_at)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
                    {req.message}
                  </p>
                </div>
                {req.status === "open" && onResolvePrivacyRequest ? (
                  <button
                    type="button"
                    onClick={() => void onResolvePrivacyRequest(req.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Marquer traitée
                  </button>
                ) : (
                  <span className="shrink-0 rounded-full bg-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    Traitée
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {storageCleanupQueue.length > 0 && (
        <section className="rounded-3xl border border-amber-500/25 bg-white/85 p-5 dark:border-amber-400/25 dark:bg-slate-900/75 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              File de nettoyage Storage ({storageCleanupQueue.filter((i) => i.status === "open").length} en attente)
            </h3>
          </div>
          <ul className="space-y-3">
            {storageCleanupQueue.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:flex-row sm:items-start"
              >
                <div className="min-w-0 space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono font-semibold text-amber-700 dark:text-amber-300">
                      {item.bucket_id}/{item.file_path}
                    </span>
                    <span className="text-slate-400">
                      {item.attempts} tentative(s) · {formatDate(item.created_at)}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{item.reason}</p>
                </div>
                {item.status === "open" && onResolveStorageCleanup ? (
                  <button
                    type="button"
                    onClick={() => void onResolveStorageCleanup(item.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-500"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Marquer purgé
                  </button>
                ) : (
                  <span className="shrink-0 rounded-full bg-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    Purgé
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {editingProject && (
        <EditProjectModal
          project={editingProject}
          onClose={() => setEditingProject(null)}
          onSave={onUpdateProject}
        />
      )}
    </div>
  );
}
