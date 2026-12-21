"use client";

import { useEffect, useRef } from "react";

interface AuroraCanvasProps {
  theme: "dark" | "light";
}

interface BlobSpec {
  x: number;
  y: number;
  r: number;
  dx: number;
  dy: number;
  phase: number;
  speed: number;
  alphaDark: number;
  alphaLight: number;
  colorDark: [number, number, number];
  colorLight: [number, number, number];
}

// Signature SONGEVIA nebula: deep violet, electric blue, sky glow, indigo depth, subtle golden star spark
const BLOBS: BlobSpec[] = [
  {
    x: 0.18,
    y: 0.28,
    r: 0.48,
    dx: 0.08,
    dy: 0.06,
    phase: 0.0,
    speed: 0.00032,
    alphaDark: 0.46,
    alphaLight: 0.20,
    colorDark: [124, 58, 237],   // #7C3AED violet
    colorLight: [139, 92, 246],  // #8B5CF6
  },
  {
    x: 0.82,
    y: 0.26,
    r: 0.46,
    dx: 0.09,
    dy: 0.07,
    phase: 1.6,
    speed: 0.00028,
    alphaDark: 0.40,
    alphaLight: 0.18,
    colorDark: [37, 99, 235],    // #2563EB electric blue
    colorLight: [59, 130, 246],
  },
  {
    x: 0.66,
    y: 0.56,
    r: 0.36,
    dx: 0.10,
    dy: 0.06,
    phase: 2.9,
    speed: 0.00034,
    alphaDark: 0.22,
    alphaLight: 0.13,
    colorDark: [56, 189, 248],   // #38BDF8 luminous sky
    colorLight: [56, 189, 248],
  },
  {
    x: 0.44,
    y: 0.84,
    r: 0.44,
    dx: 0.08,
    dy: 0.05,
    phase: 4.2,
    speed: 0.00026,
    alphaDark: 0.30,
    alphaLight: 0.12,
    colorDark: [79, 70, 229],    // #4F46E5 deep indigo
    colorLight: [99, 102, 241],
  },
  {
    x: 0.52,
    y: 0.16,
    r: 0.22,
    dx: 0.05,
    dy: 0.03,
    phase: 5.1,
    speed: 0.00024,
    alphaDark: 0.16,
    alphaLight: 0.11,
    colorDark: [251, 191, 36],   // #FBBF24 golden star accent
    colorLight: [251, 191, 36],
  },
];

// Subtle cosmic starlight motes for dark mode
const STARS: Array<{ x: number; y: number; r: number; phase: number; gold?: boolean }> = [
  { x: 0.12, y: 0.22, r: 1.2, phase: 0.4 },
  { x: 0.26, y: 0.14, r: 1.5, phase: 1.2, gold: true },
  { x: 0.38, y: 0.28, r: 1.0, phase: 2.1 },
  { x: 0.51, y: 0.11, r: 1.6, phase: 0.8, gold: true },
  { x: 0.64, y: 0.20, r: 1.1, phase: 3.4 },
  { x: 0.77, y: 0.15, r: 1.4, phase: 2.6, gold: true },
  { x: 0.88, y: 0.30, r: 1.2, phase: 4.1 },
  { x: 0.20, y: 0.74, r: 1.1, phase: 5.0 },
  { x: 0.72, y: 0.72, r: 1.3, phase: 1.9 },
  { x: 0.85, y: 0.66, r: 1.0, phase: 3.8 },
];

export default function AuroraCanvas({ theme }: AuroraCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (!window.matchMedia("(min-width: 768px)").matches) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const nextW = Math.max(1, Math.floor(rect.width));
      const nextH = Math.max(1, Math.floor(rect.height));
      if (nextW === width && Math.abs(nextH - height) < 80) return;
      width = nextW;
      height = nextH;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      const isDark = theme === "dark";
      ctx.fillStyle = isDark ? "#080716" : "#f8f7fc";
      ctx.fillRect(0, 0, width, height);

      const maxDim = Math.max(width, height);
      ctx.globalCompositeOperation = isDark ? "screen" : "multiply";

      for (const b of BLOBS) {
        const angle = reducedMotion ? b.phase : t * b.speed + b.phase;
        const cx = (b.x + Math.sin(angle) * b.dx) * width;
        const cy = (b.y + Math.cos(angle * 0.85) * b.dy) * height;
        const radius = b.r * maxDim;

        const [r, g, bl] = isDark ? b.colorDark : b.colorLight;
        const alpha = isDark ? b.alphaDark : b.alphaLight;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${alpha})`);
        grad.addColorStop(0.5, `rgba(${r}, ${g}, ${bl}, ${(alpha * 0.34).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";

      // Subtle architectural grid overlay
      ctx.strokeStyle = isDark ? "rgba(165,180,252,0.038)" : "rgba(79,70,229,0.035)";
      ctx.lineWidth = 1;
      const step = 48;
      ctx.beginPath();
      for (let x = 0; x < width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Subtle twinkling star motes in dark mode
      if (isDark) {
        for (const s of STARS) {
          const pulse = reducedMotion ? 0.7 : 0.45 + 0.45 * Math.sin(t * 0.0016 + s.phase);
          ctx.fillStyle = s.gold
            ? `rgba(254, 240, 138, ${(pulse * 0.85).toFixed(3)})`
            : `rgba(224, 231, 255, ${(pulse * 0.65).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
