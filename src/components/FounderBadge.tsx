import { Award } from "lucide-react";

export default function FounderBadge() {
  return (
    <span className="my-1 inline-flex w-fit items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-950 dark:bg-amber-300/15 dark:text-amber-200">
      <Award className="h-3.5 w-3.5" aria-hidden="true" />
      Créateur fondateur
    </span>
  );
}
