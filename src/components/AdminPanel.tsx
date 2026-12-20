"use client";

import { useState } from "react";
import { Check, Clock, Flag, Pencil, ShieldCheck, Sparkles, Trash2, X } from "lucide-react";
import {
  CATEGORY_MAP,
  type Project,
  type ProjectStatus,
  type ReportItem,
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
}

export default function AdminPanel({
  projects,
  reports,
  onModerate,
  onResolveReport,
  onUpdateProject,
  onDeleteProject,
}: AdminPanelProps) {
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
