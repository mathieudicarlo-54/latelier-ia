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
  colorDark: [number, number, number];
  colorLight: [number, number, number];
}

const BLOBS: BlobSpec[] = [
  { x: 0.18, y: 0.35, r: 0.44, dx: 0.12, dy: 0.08, phase: 0.0, speed: 0.00038, colorDark: [124, 58, 237], colorLight: [139, 92, 246] }, // Jeux
  { x: 0.82, y: 0.30, r: 0.40, dx: 0.10, dy: 0.11, phase: 1.7, speed: 0.00032, colorDark: [6, 182, 212], colorLight: [34, 211, 238] },   // Applis
  { x: 0.52, y: 0.72, r: 0.38, dx: 0.14, dy: 0.07, phase: 3.1, speed: 0.00035, colorDark: [236, 72, 153], colorLight: [244, 114, 182] }, // Images
  { x: 0.74, y: 0.75, r: 0.35, dx: 0.09, dy: 0.09, phase: 4.4, speed: 0.00041, colorDark: [16, 185, 129], colorLight: [52, 211, 153] },  // Musique
  { x: 0.30, y: 0.80, r: 0.30, dx: 0.08, dy: 0.08, phase: 5.2, speed: 0.00029, colorDark: [245, 158, 11], colorLight: [251, 191, 36] },  // Livres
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

      // Base subtle backdrop
      const isDark = theme === "dark";
      ctx.fillStyle = isDark ? "#090814" : "#f6f8ff";
      ctx.fillRect(0, 0, width, height);

      const maxDim = Math.max(width, height);
      ctx.globalCompositeOperation = isDark ? "screen" : "multiply";

      for (const b of BLOBS) {
        const angle = reducedMotion ? b.phase : t * b.speed + b.phase;
        const cx = (b.x + Math.sin(angle) * b.dx) * width;
        const cy = (b.y + Math.cos(angle * 0.85) * b.dy) * height;
        const radius = b.r * maxDim;

        const [r, g, bl] = isDark ? b.colorDark : b.colorLight;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        if (isDark) {
          grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0.42)`);
          grad.addColorStop(0.5, `rgba(${r}, ${g}, ${bl}, 0.14)`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
        } else {
          grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0.22)`);
          grad.addColorStop(0.55, `rgba(${r}, ${g}, ${bl}, 0.08)`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";

      // Subtle architectural grid overlay
      ctx.strokeStyle = isDark ? "rgba(255,255,255,0.035)" : "rgba(15,23,42,0.035)";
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
