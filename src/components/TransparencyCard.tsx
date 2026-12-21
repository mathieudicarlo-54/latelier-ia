"use client";

import Link from "next/link";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { formatProjectPrice } from "@/lib/format";
import type { Project } from "@/lib/types";

interface TransparencyCardProps {
  project: Project;
}

export default function TransparencyCard({ project }: TransparencyCardProps) {
  const id = project.identity || {
    concept: "Humain",
    production: "Générée avec l'IA",
    graphics: "Générés avec l'IA",
    art_direction: "Humaine",
    testing: "Humains",
    pricing: "Gratuit",
  };

  const formattedPrice = formatProjectPrice(project);
  const priceDisplay =
    id.pricing === "Payant" && formattedPrice !== "Gratuit" && formattedPrice !== "Payant"
      ? `Payant (${formattedPrice})`
      : formattedPrice;

  const rows = [
    { label: "Concept", value: id.concept || "Humain" },
    { label: "Programmation / Production", value: id.production || "Générée avec l'IA" },
    { label: "Graphismes", value: id.graphics || "Générés avec l'IA" },
    { label: "Direction artistique", value: id.art_direction || "Humaine" },
    { label: "Tests & équilibrage", value: id.testing || "Humains" },
    { label: "Prix", value: priceDisplay },
  ];

  return (
    <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-500/[0.06] via-transparent to-cyan-500/[0.06] p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-white">
          <ShieldCheck className="h-4 w-4 text-violet-500" />
          Carte d&apos;identité de transparence
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          <BadgeCheck className="h-3.5 w-3.5" />
          100 % IA assumé
        </span>
      </div>

      <dl className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200/70 bg-white/80 px-3 py-2 dark:border-white/10 dark:bg-slate-950/50">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Créateur
          </dt>
          <dd className="mt-0.5 text-sm font-semibold text-violet-600 dark:text-violet-300">
            <Link
              href={`/createur/${project.creator_slug || "stralyko"}`}
              className="hover:underline"
            >
              {project.creator_name}
            </Link>
          </dd>
        </div>

        {rows.map((r) => (
          <div
            key={r.label}
            className="rounded-xl border border-slate-200/70 bg-white/80 px-3 py-2 dark:border-white/10 dark:bg-slate-950/50"
          >
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              {r.label}
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-800 dark:text-slate-100">
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
