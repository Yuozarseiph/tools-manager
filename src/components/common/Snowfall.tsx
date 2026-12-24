"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n/localized-path";

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
};

const WINTER_ROUTES = new Set([
  "/",
  "/about",
  "/changelog",
  "/download",
  "/contact",
  "/docs",
]);

function isWinterRoute(rawPathname: string | null): boolean {
  const clean =
    stripLocale((rawPathname || "/").replace(/\.html$/, "")).replace(/\/+$/, "") || "/";
  return WINTER_ROUTES.has(clean) || clean.startsWith("/docs/");
}

export default function Snowfall() {
  const pathname = usePathname();
  const enabled = isWinterRoute(pathname);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (enabled) {
      root.dataset.winter = "true";
    } else {
      delete root.dataset.winter;
    }
    return () => {
      delete root.dataset.winter;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const BIN = 10; // 10px per heightmap bin (~140 bins on 1440px -> ultra-fast)
    const MAX_PILE = 16; // delicate snowbank height at bottom of viewport

    let width = 0;
    let height = 0;
    let raf = 0;
    let flakes: Flake[] = [];
    let pile = new Float32Array(0);

    const init = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const bins = Math.ceil(width / BIN) + 2;
      pile = new Float32Array(bins);
      // Gentle organic starting dusting (2–5px) so the bottom snowbank looks natural immediately
      for (let i = 0; i < bins; i++) {
        pile[i] = 2.5 + Math.sin(i * 0.18) * 1.1 + Math.cos(i * 0.07) * 0.9;
      }

      const count = Math.min(56, Math.max(24, Math.floor(width / 25)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.0 + Math.random() * 1.8,
        vy: 0.35 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.28,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.28 + Math.random() * 0.4,
      }));
    };

    const tick = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        const isDark = document.documentElement.classList.contains("dark");
        const rgb = isDark ? "230, 242, 255" : "92, 145, 214";

        // 1. Update & draw falling flakes
        for (const f of flakes) {
          f.phase += 0.012;
          f.y += f.vy;
          f.x += f.vx + Math.sin(f.phase) * 0.22;

          if (f.x > width + 4) f.x = -4;
          else if (f.x < -4) f.x = width + 4;

          const bin = Math.max(0, Math.min(pile.length - 1, Math.floor(f.x / BIN)));
          const groundY = height - pile[bin];

          if (f.y >= groundY) {
            // Settle smoothly into this bin and its neighbors
            if (pile[bin] < MAX_PILE) {
              const add = 0.22 + f.r * 0.12;
              pile[bin] = Math.min(MAX_PILE, pile[bin] + add);
              if (bin > 0) pile[bin - 1] = Math.min(MAX_PILE, pile[bin - 1] + add * 0.55);
              if (bin < pile.length - 1) pile[bin + 1] = Math.min(MAX_PILE, pile[bin + 1] + add * 0.55);
            }
            f.y = -4;
            f.x = Math.random() * width;
          }

          ctx.beginPath();
          ctx.fillStyle = `rgba(${rgb}, ${f.alpha})`;
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Draw smooth accumulated snowbank at bottom of screen (single path)
        if (pile.length > 1) {
          const grad = ctx.createLinearGradient(0, height - MAX_PILE, 0, height);
          if (isDark) {
            grad.addColorStop(0, "rgba(245, 250, 255, 0.88)");
            grad.addColorStop(0.55, "rgba(216, 234, 255, 0.72)");
            grad.addColorStop(1, "rgba(186, 214, 248, 0.55)");
          } else {
            grad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
            grad.addColorStop(0.55, "rgba(232, 242, 255, 0.88)");
            grad.addColorStop(1, "rgba(205, 224, 248, 0.78)");
          }

          ctx.beginPath();
          ctx.moveTo(0, height);
          ctx.lineTo(0, height - pile[0]);
          for (let i = 0; i < pile.length - 1; i++) {
            const x1 = i * BIN;
            const y1 = height - pile[i];
            const x2 = (i + 1) * BIN;
            const y2 = height - pile[i + 1];
            ctx.quadraticCurveTo(x1, y1, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
          }
          ctx.lineTo(width, height);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();
        }
      }
      raf = window.requestAnimationFrame(tick);
    };

    init();
    raf = window.requestAnimationFrame(tick);
    window.addEventListener("resize", init, { passive: true });

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", init);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
}
