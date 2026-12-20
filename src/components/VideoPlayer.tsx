"use client";

interface VideoPlayerProps {
  url: string;
  title: string;
}

type ParsedVideo =
  | { kind: "youtube"; id: string }
  | { kind: "vimeo"; id: string }
  | { kind: "file"; src: string }
  | null;

export function parseVideoUrl(raw: string): ParsedVideo {
  const url = raw.trim();
  if (!url) return null;

  const yt =
    url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
  if (yt) return { kind: "youtube", id: yt[1] };

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeo) return { kind: "vimeo", id: vimeo[1] };

  if (
    /\.(mp4|webm|mov)(\?.*)?$/i.test(url) ||
    url.includes("/storage/v1/object/public/media/videos/") ||
    url.startsWith("blob:")
  ) {
    return { kind: "file", src: url };
  }

  return null;
}

export default function VideoPlayer({ url, title }: VideoPlayerProps) {
  const parsed = parseVideoUrl(url);
  if (!parsed) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="block rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center text-sm font-semibold text-violet-600 hover:underline dark:border-white/10 dark:bg-white/5 dark:text-violet-300"
      >
        Voir la vidéo
      </a>
    );
  }

  return (
    <div className="relative aspect-video w-full max-w-full overflow-hidden rounded-2xl bg-black">
      {parsed.kind === "file" ? (
        <video
          src={parsed.src}
          controls
          playsInline
          preload="metadata"
          className="h-full w-full rounded-2xl bg-black object-contain"
        >
          Ton navigateur ne peut pas lire cette vidéo.
        </video>
      ) : (
        <iframe
          src={
            parsed.kind === "youtube"
              ? `https://www.youtube-nocookie.com/embed/${parsed.id}`
              : `https://player.vimeo.com/video/${parsed.id}`
          }
          title={`Démo vidéo — ${title}`}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 h-full w-full border-0"
        />
      )}
    </div>
  );
}
