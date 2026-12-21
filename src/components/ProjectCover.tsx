"use client";

import { useState } from "react";
import { CATEGORY_MAP, type CategoryId } from "@/lib/types";

interface ProjectCoverProps {
  title: string;
  category: CategoryId;
  coverUrl?: string | null;
  coverVariant?: string | null;
  className?: string;
}

export default function ProjectCover({
  title,
  category,
  coverUrl,
  coverVariant,
  className = "",
}: ProjectCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = CATEGORY_MAP[category];

  if (coverUrl && !imgFailed) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#090814]">
        <img
          src={coverUrl}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/25" />
        <img
          src={coverUrl}
          alt={title}
          onError={() => setImgFailed(true)}
          loading="lazy"
          className={`relative z-10 h-full w-full object-contain transition-transform duration-300 ease-smooth group-hover:scale-[1.03] ${className}`}
        />
      </div>    );
  }

  const renderFallback = () => {
    if (coverVariant === "lumo") return <LumoSvg />;
    if (coverVariant === "boumville") return <BoumVilleSvg />;
    if (coverVariant === "music-stralyko" || category === "musiques")
      return <MusicStralykoSvg />;
    if (coverVariant === "book-example" || category === "livres")
      return <BookExampleSvg />;
    if (coverVariant === "image-example" || category === "images")
      return <ImageExampleSvg />;
    if (coverVariant === "app-example" || category === "applications")
      return <AppExampleSvg />;
    if (coverVariant === "video-art" || category === "videos")
      return <VideoArtSvg />;
    if (coverVariant === "3d-art" || category === "creations-3d")
      return <Creation3DSvg />;
    if (coverVariant === "boardgame-art" || category === "jeux-de-societe")
      return <BoardGameSvg />;
    return <DefaultCategorySvg color={meta.color} label={meta.label} />;
  };

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {renderFallback()}
    </div>
  );
}

function LumoSvg() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="lumoBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1348" />
          <stop offset="55%" stopColor="#4c1d95" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <radialGradient id="lumoGlow" cx="50%" cy="46%" r="36%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#a78bfa" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="360" fill="url(#lumoBg)" />
      <circle cx="320" cy="170" r="155" fill="url(#lumoGlow)" />
      <ellipse cx="140" cy="340" rx="220" ry="90" fill="#312e81" />
      <ellipse cx="500" cy="350" rx="240" ry="95" fill="#3b0764" />
      <ellipse cx="320" cy="245" rx="68" ry="18" fill="rgba(0,0,0,0.28)" />
      <circle cx="320" cy="182" r="56" fill="#fef3c7" />
      <circle cx="305" cy="166" r="18" fill="#ffffff" opacity="0.5" />
      <circle cx="302" cy="180" r="7.5" fill="#1e1b4b" />
      <circle cx="338" cy="180" r="7.5" fill="#1e1b4b" />
      <circle cx="300" cy="177" r="2.5" fill="#ffffff" />
      <circle cx="336" cy="177" r="2.5" fill="#ffffff" />
      <ellipse cx="288" cy="193" rx="8" ry="4.5" fill="#f472b6" opacity="0.6" />
      <ellipse cx="352" cy="193" rx="8" ry="4.5" fill="#f472b6" opacity="0.6" />
      <path d="M 311 194 Q 320 202 329 194" stroke="#1e1b4b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <circle cx="195" cy="128" r="14" fill="#67e8f9" opacity="0.85" />
      <circle cx="458" cy="116" r="11" fill="#f9a8d4" opacity="0.85" />
      <circle cx="430" cy="212" r="9" fill="#fde047" opacity="0.85" />
      <circle cx="220" cy="222" r="7" fill="#c4b5fd" opacity="0.8" />
    </svg>
  );
}

function BoumVilleSvg() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="boumBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#18103a" />
          <stop offset="50%" stopColor="#581c87" />
          <stop offset="100%" stopColor="#9a3412" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#boumBg)" />
      <rect x="65" y="175" width="76" height="185" rx="6" fill="#312e81" />
      <rect x="155" y="128" width="90" height="232" rx="6" fill="#4338ca" />
      <rect x="405" y="146" width="82" height="214" rx="6" fill="#3730a3" />
      <rect x="502" y="190" width="74" height="170" rx="6" fill="#1e1b4b" />
      {[155, 185, 215, 245].map((y) => (
        <g key={y} fill="#fde047" opacity="0.85">
          <rect x="172" y={y} width="14" height="12" rx="2" />
          <rect x="196" y={y} width="14" height="12" rx="2" />
          <rect x="220" y={y} width="14" height="12" rx="2" />
        </g>
      ))}
      <polygon
        points="325,58 349,122 416,104 372,158 432,198 360,208 378,274 322,226 264,270 284,205 218,186 278,152 240,98 304,122"
        fill="#f97316"
        opacity="0.92"
      />
      <polygon
        points="325,92 342,135 386,126 356,162 392,190 346,195 356,236 322,206 286,232 298,192 258,180 296,158 274,124 312,138"
        fill="#fde047"
      />
      <rect x="255" y="65" width="22" height="22" rx="4" transform="rotate(-18 255 65)" fill="#c084fc" />
      <rect x="425" y="80" width="20" height="20" rx="4" transform="rotate(24 425 80)" fill="#38bdf8" />
    </svg>
  );
}

function MusicStralykoSvg() {
  const bars = [28, 52, 86, 62, 118, 92, 138, 76, 128, 102, 148, 84, 116, 68, 96, 54, 72, 40];
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="musBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#042f2e" />
          <stop offset="50%" stopColor="#065f46" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="55%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#musBg)" />
      <circle cx="320" cy="180" r="140" fill="#10b981" opacity="0.14" />
      <circle cx="320" cy="180" r="95" fill="#34d399" opacity="0.12" />
      {bars.map((h, i) => {
        const x = 96 + i * 25;
        return (
          <rect
            key={i}
            x={x}
            y={180 - h / 2}
            width="14"
            height={h}
            rx="7"
            fill="url(#barGrad)"
            opacity={0.75 + (i % 3) * 0.08}
          />
        );
      })}
    </svg>
  );
}

function BookExampleSvg() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bookBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1c1917" />
          <stop offset="55%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#bookBg)" />
      <polygon points="320,108 640,40 640,185" fill="#fde68a" opacity="0.22" />
      <polygon points="320,108 0,55 0,175" fill="#fde68a" opacity="0.15" />
      <path d="M 294 285 L 306 125 L 334 125 L 346 285 Z" fill="#fef3c7" opacity="0.9" />
      <rect x="302" y="96" width="36" height="30" rx="6" fill="#fbbf24" />
      <circle cx="320" cy="111" r="10" fill="#ffffff" />
      <path d="M 298 96 L 320 74 L 342 96 Z" fill="#f59e0b" />
      <path d="M 0 288 Q 160 260 320 288 T 640 288 L 640 360 L 0 360 Z" fill="#1e293b" />
      <circle cx="150" cy="84" r="24" fill="#fde68a" opacity="0.8" />
    </svg>
  );
}

function ImageExampleSvg() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="imgBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b0764" />
          <stop offset="50%" stopColor="#be185d" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#imgBg)" />
      <circle cx="455" cy="108" r="52" fill="#fbcfe8" opacity="0.85" />
      <ellipse cx="220" cy="210" rx="95" ry="26" fill="#f472b6" opacity="0.35" />
      <path d="M 155 205 L 285 205 L 245 278 L 195 278 Z" fill="#1e1b4b" />
      <rect x="196" y="136" width="22" height="69" rx="4" fill="#fdf2f8" opacity="0.92" />
      <rect x="224" y="114" width="28" height="91" rx="4" fill="#fce7f3" opacity="0.95" />
      <path d="M 380 230 L 490 230 L 456 286 L 414 286 Z" fill="#312e81" />
      <rect x="415" y="168" width="40" height="62" rx="4" fill="#f9a8d4" opacity="0.9" />
    </svg>
  );
}

function AppExampleSvg() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="appBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#082f49" />
          <stop offset="55%" stopColor="#0e7490" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#appBg)" />
      <rect x="128" y="66" width="384" height="228" rx="18" fill="#0f172a" fillOpacity="0.88" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="2" />
      <circle cx="156" cy="92" r="6" fill="#f43f5e" />
      <circle cx="176" cy="92" r="6" fill="#f59e0b" />
      <circle cx="196" cy="92" r="6" fill="#10b981" />
      <rect x="156" y="120" width="160" height="16" rx="8" fill="#22d3ee" opacity="0.85" />
      <rect x="156" y="150" width="320" height="10" rx="5" fill="#94a3b8" opacity="0.4" />
      <rect x="156" y="170" width="260" height="10" rx="5" fill="#94a3b8" opacity="0.3" />
      <rect x="156" y="206" width="145" height="58" rx="12" fill="#06b6d4" opacity="0.22" stroke="#22d3ee" strokeOpacity="0.4" />
      <rect x="316" y="206" width="168" height="58" rx="12" fill="#7c3aed" opacity="0.25" stroke="#a78bfa" strokeOpacity="0.4" />
    </svg>
  );
}

function VideoArtSvg() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="vidBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2a0a12" />
          <stop offset="50%" stopColor="#991b1b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#vidBg)" />
      {/* Cinema frame & sprockets */}
      <rect x="86" y="54" width="468" height="252" rx="18" fill="#0f172a" fillOpacity="0.72" stroke="#f87171" strokeOpacity="0.4" strokeWidth="2" />
      {[104, 152, 200, 248, 296, 344, 392, 440, 488].map((x) => (
        <g key={x} fill="#fecaca" opacity="0.25">
          <rect x={x} y="66" width="24" height="10" rx="3" />
          <rect x={x} y="284" width="24" height="10" rx="3" />
        </g>
      ))}
      <circle cx="320" cy="180" r="54" fill="#ef4444" fillOpacity="0.25" stroke="#f87171" strokeWidth="2" />
      <polygon points="306,154 352,180 306,206" fill="#ffffff" />
    </svg>
  );
}

function Creation3DSvg() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="c3dBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0b1838" />
          <stop offset="50%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#c3dBg)" />
      {/* Isometric 3D wireframe + shaded cube */}
      <polygon points="320,66 438,132 320,198 202,132" fill="#93c5fd" fillOpacity="0.88" />
      <polygon points="202,132 320,198 320,308 202,242" fill="#3b82f6" fillOpacity="0.82" />
      <polygon points="438,132 320,198 320,308 438,242" fill="#1e40af" fillOpacity="0.92" />
      <polyline points="320,66 438,132 438,242 320,308 202,242 202,132 320,66" fill="none" stroke="#dbeafe" strokeWidth="2.5" opacity="0.85" />
      <line x1="320" y1="198" x2="320" y2="308" stroke="#dbeafe" strokeWidth="2" opacity="0.7" />
      {/* Orbit ring */}
      <ellipse cx="320" cy="186" rx="190" ry="52" fill="none" stroke="#60a5fa" strokeWidth="2" strokeDasharray="6 6" opacity="0.5" transform="rotate(-14 320 186)" />
    </svg>
  );
}

function BoardGameSvg() {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.04]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2c1104" />
          <stop offset="50%" stopColor="#c2410c" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#bgBg)" />
      {/* Hexagonal board tiles */}
      <g fill="#fdba74" fillOpacity="0.22" stroke="#fb923c" strokeWidth="2">
        <polygon points="320,90 366,116 366,168 320,194 274,168 274,116" />
        <polygon points="228,142 274,168 274,220 228,246 182,220 182,168" />
        <polygon points="412,142 458,168 458,220 412,246 366,220 366,168" />
        <polygon points="320,194 366,220 366,272 320,298 274,272 274,220" />
      </g>
      {/* Stylized die & meeple */}
      <rect x="284" y="106" width="72" height="72" rx="14" fill="#fff7ed" />
      <circle cx="304" cy="126" r="6" fill="#ea580c" />
      <circle cx="336" cy="126" r="6" fill="#ea580c" />
      <circle cx="320" cy="142" r="6" fill="#ea580c" />
      <circle cx="304" cy="158" r="6" fill="#ea580c" />
      <circle cx="336" cy="158" r="6" fill="#ea580c" />
    </svg>
  );
}

function DefaultCategorySvg({ color, label }: { color: string; label: string }) {
  return (
    <svg viewBox="0 0 640 360" className="h-full w-full object-cover" xmlns="http://www.w3.org/2000/svg">
      <rect width="640" height="360" fill="#0f172a" />
      <circle cx="180" cy="120" r="160" fill={color} opacity="0.28" />
      <circle cx="480" cy="260" r="180" fill={color} opacity="0.18" />
      <text x="320" y="190" textAnchor="middle" fill="#ffffff" opacity="0.22" fontSize="36" fontWeight="700" fontFamily="sans-serif">
        {label.toUpperCase()}
      </text>
    </svg>
  );
}
