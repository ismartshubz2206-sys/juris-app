"use client";

/**
 * A field of tiny floating particles — used by the boot animation and the
 * welcome note. Battery-conscious: pauses when the tab is hidden, honours
 * prefers-reduced-motion by rendering a static field.
 */

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface Particle {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  drift: number;
}

export function ParticleCanvas({
  density = 46,
  className,
  color = "196, 181, 253",
  maxRadius = 1.4,
}: {
  density?: number;
  className?: string;
  color?: string;
  maxRadius?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let raf = 0;
    let particles: Particle[] = [];
    let running = true;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawn = () => {
      const count = Math.round(density * Math.min(1.2, Math.max(0.5, width / 390)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.4 + Math.random() * maxRadius,
        baseAlpha: 0.15 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.08 + Math.random() * 0.22,
        drift: (Math.random() - 0.5) * 0.12,
      }));
    };

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        const twinkle = 0.5 + 0.5 * Math.sin(t / 1400 + p.phase);
        const alpha = p.baseAlpha * (0.35 + 0.65 * twinkle);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
        ctx.fill();

        if (!reduced) {
          p.y -= p.speed;
          p.x += p.drift;
          if (p.y < -4) {
            p.y = height + 4;
            p.x = Math.random() * width;
          }
          if (p.x < -4) p.x = width + 4;
          if (p.x > width + 4) p.x = -4;
        }
      }
    };

    const loop = (t: number) => {
      if (!running) return;
      if (!document.hidden) drawFrame(t);
      raf = requestAnimationFrame(loop);
    };

    resize();
    spawn();
    drawFrame(0);
    if (!reduced) raf = requestAnimationFrame(loop);

    const onResize = () => {
      resize();
      spawn();
      drawFrame(0);
    };
    window.addEventListener("resize", onResize);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [density, color, maxRadius]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    />
  );
}
