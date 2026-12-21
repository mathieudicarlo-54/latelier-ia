"use client";

import Link from "next/link";
import { ArrowUpRight, Heart, MessageCircle, Sparkles, Trophy } from "lucide-react";
import {
  CATEGORY_MAP,
  getTotalCriteriaVotes,
  type Project,
  type VoteType,
} from "@/lib/types";
import { makeVoteKey } from "@/lib/votes";
import ProjectCover from "./ProjectCover";
import AudioPlayer from "./AudioPlayer";

interface ProjectCardProps {
  project: Project;
  commentCount: number;
  votedKeys: string[];
  onCastVote: (projectId: string, voteType: VoteType) => void;
  onSelect: (project: Project) => void;
  rank?: number;
  totalVotes?: number;
}

const RANK_STYLES: Record<number, string> = {
  1: "border-amber-200/60 bg-amber-400 text-slate-950",
  2: "border-slate-100/60 bg-slate-300 text-slate-900",
  3: "border-orange-200/60 bg-orange-500 text-white",
};

export default function ProjectCard({
  project,
  commentCount,
  votedKeys,
  onCastVote,
  onSelect,
  rank,
  totalVotes: rankVotes,
}: ProjectCardProps) {
  const cat = CATEGORY_MAP[project.category];
  const hasWantMore = votedKeys.includes(makeVoteKey(project.id, "want_more"));
  const totalVotes = getTotalCriteriaVotes(project);
  const pricing = project.identity?.pricing || "Gratuit";

  return (
    <article
      onClick={() => onSelect(project)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(project);
        }
      }}
      style={
        {
          "--cat-color": cat.color,
          "--cat-glow": cat.glow,
        } as React.CSSProperties
      }
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/85 shadow-sm backdrop-blur-md transition-all duration-300 ease-smooth hover:-translate-y-1 hover:border-[var(--cat-color)] hover:shadow-[0_14px_36px_-14px_var(--cat-glow)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cat-color)] dark:border-white/10 dark:bg-slate-900/75"
    >
      {/* 16:9 Visual Cover */}
      <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
        <ProjectCover
          title={project.title}
          category={project.category}
          coverUrl={project.cover_url}
          coverVariant={project.cover_variant}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

        {rank !== undefined && (
          <div
            className={`absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold shadow-sm backdrop-blur-sm ${
              RANK_STYLES[rank] || "border-white/20 bg-black/55 text-white"
            }`}
            title={`Classement : #${rank} — ${rankVotes ?? 0} vote${(rankVotes ?? 0) > 1 ? "s" : ""}`}
          >
            {rank <= 3 && <Trophy className="h-3 w-3" />}
            <span>#{rank}</span>
            <span className="font-medium opacity-80">
              · {rankVotes ?? 0} vote{(rankVotes ?? 0) > 1 ? "s" : ""}
            </span>
          </div>
        )}

        {/* Top Badges */}
        <div className={`absolute left-3 top-3 flex flex-wrap items-center gap-1.5 ${rank !== undefined ? "right-28" : "right-3"}`}>
          <span
            style={{ backgroundColor: cat.color }}
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-sm"
          >
            {cat.label}
          </span>
          {project.featured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/95 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950 shadow-sm">
              <Sparkles className="h-3 w-3" />
              Sélection
            </span>
          )}
          <span className="inline-flex items-center rounded-full border border-white/20 bg-black/50 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
            {pricing === "Payant" && project.identity?.price_amount
              ? project.identity.price_amount
              : pricing}
          </span>
        </div>

        {/* Creator Link */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white/90">
          <Link
            href={`/createur/${project.creator_slug || "stralyko"}`}
            onClick={(e) => e.stopPropagation()}
            className="truncate font-medium drop-shadow-sm hover:text-white hover:underline"
          >
            par {project.creator_name}
          </Link>
          <Link
            href={`/creation/${project.slug}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-sm transition hover:bg-black/80"
          >
            <span>Fiche</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-[var(--cat-color)] dark:text-white">
          {project.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {project.pitch}
        </p>

        {/* Integrated Audio Player */}
        {project.audio_url && (
          <div className="mt-3">
            <AudioPlayer
              src={project.audio_url}
              compact
              accentColor={cat.color}
            />
          </div>
        )}

        {/* AI Tools Pills */}
        {project.ai_tools.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {project.ai_tools.slice(0, 3).map((tool) => (
              <span
                key={tool}
                className="rounded-md border border-slate-200 bg-slate-100/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                {tool}
              </span>
            ))}
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3.5 text-xs dark:border-white/10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCastVote(project.id, "want_more");
            }}
            aria-pressed={hasWantMore}
            title={hasWantMore ? "Cliquer pour retirer ton vote" : undefined}
            style={
              hasWantMore
                ? {
                    backgroundColor: cat.softBg,
                    borderColor: cat.color,
                    color: cat.color,
                  }
                : undefined
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold cursor-pointer transition-all duration-200 active:scale-95 ${
              hasWantMore
                ? "hover:opacity-80"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Voir la suite</span>
            <span className="tabular-nums opacity-90">
              {project.want_more_count || 0}
            </span>
          </button>

          <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
            <span
              title="Total des votes sur les 5 critères"
              className="inline-flex items-center gap-1 font-medium"
            >
              <Heart className="h-3.5 w-3.5" />
              <span className="tabular-nums">{totalVotes}</span>
            </span>
            <span
              title="Commentaires"
              className="inline-flex items-center gap-1 font-medium"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span className="tabular-nums">{commentCount}</span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
