"use client";

import {
  Cpu,
  Heart,
  Lightbulb,
  Rocket,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  CATEGORY_MAP,
  VOTE_CRITERIA,
  type Project,
  type VoteType,
} from "@/lib/types";
import { makeVoteKey } from "@/lib/votes";

interface VotePanelProps {
  project: Project;
  votedKeys: string[];
  onCastVote: (projectId: string, voteType: VoteType) => void;
  errorMessage?: string | null;
}

const ICONS: Record<Exclude<VoteType, "want_more">, React.ComponentType<{ className?: string }>> = {
  originality: Lightbulb,
  execution: Wrench,
  favorite: Heart,
  potential: Rocket,
  technical: Cpu,
};

export default function VotePanel({
  project,
  votedKeys,
  onCastVote,
  errorMessage = null,
}: VotePanelProps) {
  const cat = CATEGORY_MAP[project.category];
  const hasWantMore = votedKeys.includes(makeVoteKey(project.id, "want_more"));

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5">
      {/* Prominent CTA: Je veux voir la suite */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Tu veux encourager ce créateur ?
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Montre-lui que son idée mérite d&apos;aller plus loin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onCastVote(project.id, "want_more")}
          aria-pressed={hasWantMore}
          title={hasWantMore ? "Cliquer pour retirer ton vote" : undefined}
          style={
            hasWantMore
              ? { backgroundColor: cat.color, borderColor: cat.color }
              : undefined
          }
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold cursor-pointer transition-all active:scale-95 ${
            hasWantMore
              ? "text-white shadow-lg hover:opacity-90"
              : "border-violet-500/40 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md hover:brightness-110"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Je veux voir la suite</span>
          <span className="rounded-full bg-black/20 px-2 py-0.5 text-xs tabular-nums">
            {project.want_more_count || 0}
          </span>
        </button>
      </div>

      {errorMessage && (
        <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
          {errorMessage}
        </p>
      )}

      {/* 5 Independent Rating Criteria */}
      <div className="border-t border-slate-200/70 pt-4 dark:border-white/10">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Évaluer cette création (5 critères indépendants)
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {VOTE_CRITERIA.map((criterion) => {
            const Icon = ICONS[criterion.id];
            const active = votedKeys.includes(
              makeVoteKey(project.id, criterion.id)
            );
            const count = project[criterion.field] || 0;

            return (
              <button
                key={criterion.id}
                type="button"
                onClick={() => onCastVote(project.id, criterion.id)}
                aria-pressed={active}
                title={active ? "Cliquer pour retirer ton vote" : undefined}
                style={
                  active
                    ? {
                        backgroundColor: cat.softBg,
                        borderColor: cat.color,
                        color: cat.color,
                      }
                    : undefined
                }
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] ${
                  active
                    ? "hover:opacity-80"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-950/50 dark:text-slate-200 dark:hover:bg-white/10"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{criterion.label}</span>
                </span>
                <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] tabular-nums dark:bg-white/10">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
