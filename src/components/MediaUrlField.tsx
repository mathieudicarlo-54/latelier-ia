"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Video } from "lucide-react";
import { uploadMediaFile } from "@/lib/upload";
import { parseVideoUrl } from "./VideoPlayer";

interface MediaUrlFieldProps {
  kind: "image" | "video";
  label: string;
  value: string;
  onChange: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

const inputCls =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/60 dark:text-white";

export default function MediaUrlField({ kind, label, value, onChange, onUploadingChange }: MediaUrlFieldProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    onUploadingChange?.(true);
    try {
      const url = await uploadMediaFile(file, kind === "image" ? "covers" : "videos");
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "L'envoi du fichier a échoué.");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const videoKnown = kind === "video" && value.trim() ? parseVideoUrl(value) : null;

  return (
    <div className="min-w-0 space-y-2">
      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">{label}</label>
      <input
        className={inputCls}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={kind === "image" ? "https://... ou /demos/image.png" : "https://youtu.be/... , https://vimeo.com/... ou lien .mp4"}
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-500/20 disabled:opacity-60 dark:text-violet-300"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : kind === "image" ? <ImagePlus className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
          <span className="truncate">
            {uploading ? "Envoi en cours..." : kind === "image" ? "Choisir une image sur mon appareil" : "Envoyer une vidéo MP4 (max 50 Mo)"}
          </span>
        </button>
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-xs font-medium text-slate-500 hover:text-rose-500 dark:text-slate-400">
            Retirer
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept={kind === "image" ? "image/*" : "video/mp4,video/webm,video/quicktime"}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      {kind === "image" && value.trim() && (
        <div className="aspect-video w-40 max-w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-white/10">
          <img src={value} alt="Aperçu de la couverture" className="h-full w-full object-cover" />
        </div>
      )}
      {kind === "video" && value.trim() && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {videoKnown ? `Vidéo reconnue : ${videoKnown.kind === "youtube" ? "YouTube" : videoKnown.kind === "vimeo" ? "Vimeo" : "fichier vidéo"}` : "Lien non reconnu : il s'affichera comme un simple lien."}
        </p>
      )}
      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}
