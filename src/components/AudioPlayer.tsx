"use client";

import { useRef, useState } from "react";
import { Pause, Play, Volume2 } from "lucide-react";

interface AudioPlayerProps {
  src: string;
  compact?: boolean;
  accentColor?: string;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function AudioPlayer({
  src,
  compact = false,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().then(
        () => setPlaying(true),
        () => setPlaying(false)
      );
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const val = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`flex items-center gap-3 rounded-xl border border-violet-500/20 bg-violet-50/90 px-3 py-2 backdrop-blur-md dark:border-indigo-400/20 dark:bg-[#191538]/90 ${
        compact ? "" : "p-3.5"
      }`}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => setPlaying(false)}
      />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? "Mettre en pause" : "Écouter l'extrait"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-500 text-white shadow-md shadow-violet-600/30 transition-transform duration-200 hover:scale-105 hover:brightness-110 active:scale-95"
      >
        {playing ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="h-4 w-4 translate-x-[1px] fill-current" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-indigo-950/90 dark:text-indigo-100/90">
          <span className="flex items-center gap-1.5 truncate">
            <Volume2 className="h-3.5 w-3.5 text-violet-600 dark:text-sky-400" />
            {compact ? "Écouter la démo" : "Lecteur audio intégré"}
          </span>
          <span className="tabular-nums text-indigo-700/80 dark:text-indigo-200/80">
            {formatTime(currentTime)} / {duration ? formatTime(duration) : "3:00"}
          </span>
        </div>

        <div className="relative flex h-2 items-center">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-950/12 dark:bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-400 transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Position dans le morceau"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
      </div>
    </div>
  );
}
