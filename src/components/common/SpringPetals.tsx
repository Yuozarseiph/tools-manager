"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getUiPrefs, UI_PREFS_EVENT } from "@/lib/utils/ui-prefs";

const ALLOWED_SLUGS = new Set(["", "about", "changelog", "download", "contact", "docs"]);

function isAllowedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  const parts = pathname.split("/").filter(Boolean);
  const rest = parts[0] === "fa" || parts[0] === "en" ? parts.slice(1) : parts;
  if (rest.length === 0) return true;
  if (rest.length === 1 && ALLOWED_SLUGS.has(rest[0])) return true;
  return false;
}

interface Petal {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vy: number;
  vx: number;
  angle: number;
  spin: number;
  swayPhase: number;
  swayAmp: number;
  color: string;
  alpha: number;
}

interface Blade {
  x: number;
  h: number;
  baseLean: number;
  phase: number;
  gustOffset: number;
  bend: number;
  vel: number;
  colorIdx: number;
}

const PETAL_COLORS = ["#fbcfe8", "#f9a8d4", "#fce7f3", "#fff1f2"];
const GRASS_COLORS = [
  "rgba(34, 197, 94, 0.45)",
  "rgba(74, 222, 128, 0.42)",
  "rgba(22, 163, 74, 0.50)",
  "rgba(134, 239, 172, 0.36)",
];

export default function SpringPetals() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [prefEnabled, setPrefEnabled] = useState(true);

  useEffect(() => {
    const sync = () => {
      const p = getUiPrefs();
      setPrefEnabled(p.seasonalEffects && !p.reduceMotion);
    };
    sync();
    window.addEventListener(UI_PREFS_EVENT, sync);
    return () => window.removeEventListener(UI_PREFS_EVENT, sync);
  }, []);

  const enabled = prefEnabled && isAllowedPath(pathname);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const buildGrass = (): Blade[] => {
      const bladeCount = Math.min(280, Math.max(95, Math.floor(width / 5.5)));
      return Array.from({ length: bladeCount }, (_, i) => {
        const jitter = (Math.random() - 0.5) * 8;
        return {
          x: (i / (bladeCount - 1)) * width + jitter,
          h: 12 + Math.random() * 22,
          baseLean: (Math.random() - 0.5) * 7,
          phase: Math.random() * Math.PI * 2,
          gustOffset: Math.random() * 100,
          bend: 0,
          vel: 0,
          colorIdx: Math.floor(Math.random() * GRASS_COLORS.length),
        };
      });
    };

    let blades: Blade[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      blades = buildGrass();
    };
    resize();

    const count = width < 640 ? 10 : 18;
    const spawnPetal = (randomY: boolean): Petal => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12 - Math.random() * 40,
      rx: 3.5 + Math.random() * 3.5,
      ry: 2 + Math.random() * 2,
      vy: 0.35 + Math.random() * 0.45,
      vx: -0.15 + Math.random() * 0.3,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.25 + Math.random() * 0.35,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      alpha: 0.32 + Math.random() * 0.33,
    });

    const petals: Petal[] = Array.from({ length: count }, () => spawnPetal(true));
    let rafId = 0;
    let paused = document.hidden;
    let time = 0;

    // Pointer tracking for interactive grass sway (mouse & touch)
    let prevPtrX = -9999;
    const disturbGrass = (clientX: number, clientY: number) => {
      if (clientY < height - 110) {
        prevPtrX = clientX;
        return;
      }
      const dx = prevPtrX === -9999 ? 0 : Math.max(-24, Math.min(24, clientX - prevPtrX));
      prevPtrX = clientX;
      const radius = 85;
      for (let i = 0; i < blades.length; i++) {
        const b = blades[i];
        const dist = b.x - clientX;
        const absDist = Math.abs(dist);
        if (absDist < radius) {
          const strength = 1 - absDist / radius;
          const push = dx !== 0 ? dx * 0.22 * strength : (dist >= 0 ? 1 : -1) * 2.2 * strength;
          b.vel += push;
        }
      }
    };

    const onMouseMove = (e: MouseEvent) => disturbGrass(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) disturbGrass(t.clientX, t.clientY);
    };
    const onPointerReset = () => {
      prevPtrX = -9999;
    };
    const onVisibility = () => {
      paused = document.hidden;
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (paused) return;

      time += 0.022;
      ctx.clearRect(0, 0, width, height);

      // 1. Floating spring petals
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.swayPhase += 0.015;
        p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.vy;
        p.angle += p.spin;

        if (p.y > height + 16 || p.x < -24 || p.x > width + 24) {
          petals[i] = spawnPetal(false);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Lush interactive swaying grass (batched into 4 stroke calls for low CPU)
      ctx.lineCap = "round";
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = 1;

      for (let c = 0; c < GRASS_COLORS.length; c++) {
        ctx.strokeStyle = GRASS_COLORS[c];
        ctx.beginPath();
        for (let i = 0; i < blades.length; i++) {
          const b = blades[i];
          if (b.colorIdx !== c) continue;

          // Only run spring physics when disturbed
          if (Math.abs(b.bend) > 0.05 || Math.abs(b.vel) > 0.05) {
            b.vel += -b.bend * 0.09;
            b.vel *= 0.86;
            b.bend = Math.max(-24, Math.min(24, b.bend + b.vel));
          } else {
            b.bend = 0;
            b.vel = 0;
          }

          // Intermittent random gust: only ~25% of blades gently sway at any moment
          const gust = Math.sin(time * 0.45 + b.gustOffset);
          const breeze = gust > 0.55 ? Math.sin(time * 1.4 + b.phase) * (gust - 0.55) * 6.5 : 0;

          const tipOffset = b.baseLean + breeze + b.bend;
          const tipX = b.x + tipOffset;
          const tipY = height - b.h + Math.min(6, Math.abs(b.bend) * 0.18);
          const ctrlX = b.x + tipOffset * 0.35;
          const ctrlY = height - b.h * 0.55;

          ctx.moveTo(b.x, height + 1);
          ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
        }
        ctx.stroke();
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("mouseleave", onPointerReset);
    window.addEventListener("touchend", onPointerReset);
    document.addEventListener("visibilitychange", onVisibility);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("mouseleave", onPointerReset);
      window.removeEventListener("touchend", onPointerReset);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    />
  );
}
