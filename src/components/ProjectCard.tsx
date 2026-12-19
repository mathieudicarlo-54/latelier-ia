"use client";

import { ArrowUp, MessageCircle, Sparkles } from "lucide-react";
import { CATEGORY_MAP, type Project } from "@/lib/types";
import ProjectCover from "./ProjectCover";
import AudioPlayer from "./AudioPlayer";

interface ProjectCardProps {
  project: Project;
  commentCount: number;
  hasVoted: boolean;
  onVote: (projectId: string) => void;
  onSelect: (project: Project) => void;
}

export default function ProjectCard({
  project,
  commentCount,
  hasVoted,
  onVote,
  onSelect,
}: ProjectCardProps) {
  const cat = CATEGORY_MAP[project.category];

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

        {/* Subtle bottom gradient for badge legibility */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span
            style={{ backgroundColor: cat.color }}
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-sm"
          >
            {cat.label}
          </span>
          {project.featured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950 shadow-sm">
              <Sparkles className="h-3 w-3" />
              Coup de cœur
            </span>
          )}
          {project.is_example && (
            <span className="inline-flex items-center rounded-full border border-white/25 bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">
              Exemple
            </span>
          )}
        </div>

        {/* Creator tag */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white/90">
          <span className="truncate font-medium drop-shadow-sm">
            par {project.creator_name}
          </span>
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

        {/* Integrated Audio Player for Music / audio demos */}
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
        <div className="mt-auto flex items-center justify-between border-t border-slate-200/70 pt-3.5 text-xs dark:border-white/10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onVote(project.id);
            }}
            style={
              hasVoted
                ? {
                    backgroundColor: cat.softBg,
                    borderColor: cat.color,
                    color: cat.color,
                  }
                : undefined
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold transition-all duration-200 active:scale-95 ${
              hasVoted
                ? ""
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            }`}
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Bonne idée</span>
            <span className="tabular-nums opacity-90">{project.votes}</span>
          </button>

          <span className="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400">
            <MessageCircle className="h-3.5 w-3.5" />
            <span className="tabular-nums">{commentCount}</span>
            <span className="hidden sm:inline">avis</span>
          </span>
        </div>
      </div>
    </article>
  );
}
