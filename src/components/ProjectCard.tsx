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
import { formatProjectPrice } from "@/lib/format";
import ProjectCover from "./ProjectCover";
import AudioPlayer from "./AudioPlayer";

import FounderBadge from "./FounderBadge";

interface ProjectCardProps {
  founder?: boolean;
  debut?: boolean;
  project: Project;
  commentCount: number;
  votedKeys: string[];
  onCastVote: (projectId: string, voteType: VoteType) => void;
  onSelect: (project: Project) => void;
  rank?: number;
  totalVotes?: number;
}

const RANK_STYLES: Record<number, string> = {
  1: "border-amber-200/80 bg-gradient-to-r from-amber-300 to-yellow-400 text-[#14112E] shadow-amber-400/25",
  2: "border-slate-100/70 bg-slate-200/95 text-[#14112E]",
  3: "border-orange-200/60 bg-orange-500/95 text-white",
};

export default function ProjectCard({
  project, founder, debut,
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
  const priceLabel = formatProjectPrice(project);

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
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-indigo-950/10 bg-white/95 shadow-sm backdrop-blur-md transition-all duration-300 ease-smooth hover:-translate-y-1 hover:border-violet-500/45 hover:shadow-[0_14px_40px_-12px_rgba(124,58,237,0.35)] focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-indigo-400/15 dark:bg-[#13112B]/85 dark:hover:border-violet-400/45 dark:hover:shadow-[0_14px_44px_-12px_rgba(124,58,237,0.42)]"
    >
      {/* 16:9 Visual Cover — 100% visible (object-contain + ambient blurred backdrop in ProjectCover) */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#080716]">
        <ProjectCover
          title={project.title}
          category={project.category}
          coverUrl={project.cover_url}
          coverVariant={project.cover_variant}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-20 bg-gradient-to-t from-[#080716]/80 via-[#080716]/30 to-transparent" />

        {(rankVotes ?? totalVotes + (project.want_more_count || 0)) === 0 ? (
          <span className="absolute right-3 top-3 z-20 rounded-full border border-violet-300/40 bg-indigo-950/95 px-2 py-0.5 text-[11px] font-semibold text-white">
            Nouveau
          </span>
        ) : rank !== undefined && (
          <div
            className={`absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-sm backdrop-blur-sm ${
              RANK_STYLES[rank] || "border-white/20 bg-[#080716]/70 text-white"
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
        <div className={`absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5 ${rank !== undefined ? "right-28" : "right-24"}`}>
          <span
            style={{ backgroundColor: cat.color }}
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-sm"
          >
            {cat.label}
          </span>
          {project.featured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/70 bg-gradient-to-r from-amber-300 to-yellow-400 px-2.5 py-0.5 text-[11px] font-semibold text-[#14112E] shadow-sm">
              <Sparkles className="h-3 w-3" />
              Sélection
            </span>
          )}
          <span className="inline-flex items-center rounded-full border border-white/20 bg-[#080716]/60 px-2 py-0.5 text-[10px] font-medium text-white/95 backdrop-blur-sm">
            {priceLabel}
          </span>
        </div>

        {/* Creator Link */}
        <div className="absolute bottom-2.5 left-3 right-3 z-20 flex items-center justify-between gap-2 text-xs text-white/90">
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
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-white/15 bg-[#080716]/65 px-2.5 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-sm transition hover:border-violet-400/50 hover:bg-violet-600/80"
          >
            <span>Fiche</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-4">
        {(founder || debut) && <div className="mb-1 flex flex-wrap items-center gap-x-2">
          {founder && <FounderBadge />}
          {debut && <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">Première création</span>}
        </div>}
        <h3 className="font-display text-lg font-bold leading-snug text-[#14112E] transition-colors group-hover:text-violet-600 dark:text-white dark:group-hover:text-sky-300">
          {project.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-indigo-100/75">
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
                className="rounded-md border border-indigo-950/10 bg-indigo-50/70 px-2 py-0.5 text-[11px] font-medium text-indigo-900/80 dark:border-indigo-400/15 dark:bg-indigo-950/50 dark:text-indigo-200/85"
              >
                {tool}
              </span>
            ))}
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-indigo-950/10 pt-3.5 text-xs dark:border-indigo-400/15">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCastVote(project.id, "want_more");
            }}
            aria-pressed={hasWantMore}
            title={hasWantMore ? "Cliquer pour retirer ton vote" : undefined}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold transition-all duration-200 active:scale-95 ${
              hasWantMore
                ? "border-violet-400/60 bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm shadow-violet-600/25 hover:brightness-110"
                : "border-indigo-950/12 bg-indigo-50/60 text-indigo-950 hover:border-violet-400/50 hover:bg-violet-50 dark:border-indigo-400/20 dark:bg-white/5 dark:text-indigo-100 dark:hover:border-violet-400/45 dark:hover:bg-violet-500/15"
            }`}
          >
            <Sparkles className={`h-3.5 w-3.5 ${hasWantMore ? "text-amber-300" : "text-amber-500 dark:text-amber-400"}`} />
            <span>Voir la suite</span>
            <span className="tabular-nums opacity-90">
              {project.want_more_count || 0}
            </span>
          </button>

          <div className="flex items-center gap-3 text-slate-500 dark:text-indigo-200/70">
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
