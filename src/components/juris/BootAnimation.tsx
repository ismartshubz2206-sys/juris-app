"use client";

/**
 * JURIS boot animation.
 *
 * Sequence (first launch / replay):
 *   0.0s  near-black background
 *   0.0s  particles fade in
 *   0.7s  a small violet light appears at the centre
 *   0.9s  the light expands into a softly glowing orb
 *   2.1s  the JURIS wordmark is revealed
 *   2.8s  the tagline fades in
 *   4.1s  transition onward
 *
 * Returning users see a short splash (wordmark + tagline, ~1.4s).
 * Reduced-motion users get a calm static reveal. A skip button appears
 * shortly after the sequence begins, and the animation never blocks the
 * app for long.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ParticleCanvas } from "./ParticleCanvas";
import { APP_TAGLINE } from "@/lib/constants";

export function BootAnimation({
  full,
  onFinish,
}: {
  full: boolean;
  onFinish: () => void;
}) {
  const reduced = useReducedMotion();
  const [showSkip, setShowSkip] = useState(false);
  const finished = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    timers.current.forEach(clearTimeout);
    onFinish();
  };

  useEffect(() => {
    const add = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

    if (reduced) {
      add(finish, 1200);
      return () => timers.current.forEach(clearTimeout);
    }

    if (full) {
      add(() => setShowSkip(true), 900);
      add(finish, 4150);
    } else {
      add(finish, 1500);
    }
    return () => timers.current.forEach(clearTimeout);
  }, [full, reduced, finish]);

  // Space to skip — small accessibility nicety for keyboard users.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  const wordmark = useMemo(
    () => (
      <motion.h1
        initial={{ opacity: 0, y: 10, letterSpacing: "0.85em" }}
        animate={{ opacity: 1, y: 0, letterSpacing: "0.42em" }}
        transition={{ duration: 0.9, ease: [0.21, 0.47, 0.32, 0.98], delay: full ? 2.1 : 0.15 }}
        className="pl-[0.42em] font-sans text-[30px] font-light uppercase text-gradient-violet text-glow-lavender"
        aria-label="JURIS"
      >
        JURIS
      </motion.h1>
    ),
    [full]
  );

  const tagline = (
    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, delay: full ? 2.85 : 0.5 }}
      className="font-serif text-[13.5px] italic tracking-wide text-juris-mist"
    >
      {APP_TAGLINE}
    </motion.p>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#040308]"
      role="dialog"
      aria-label="JURIS is starting"
    >
      {/* Subtle radial ambience */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(38rem 26rem at 50% 42%, rgba(76, 29, 149, 0.12), transparent 65%)",
        }}
      />

      <ParticleCanvas density={full ? 64 : 30} />

      {/* Centre light / orb */}
      {(!reduced || full) && (
        <div className="relative flex h-40 w-40 items-center justify-center" aria-hidden>
          {/* the seed of light */}
          <motion.div
            initial={{ scale: 0.05, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              duration: reduced ? 0.4 : 1.5,
              delay: reduced ? 0 : 0.75,
              ease: [0.16, 0.84, 0.44, 1],
            }}
            className="absolute h-full w-full"
          >
            {/* glow halo */}
            <div
              className="absolute inset-0 rounded-full blur-2xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(139,92,246,0.5) 0%, rgba(124,58,237,0.22) 45%, transparent 70%)",
                animation: reduced ? undefined : "breathe 4.5s ease-in-out infinite",
              }}
            />
            {/* orb core */}
            <div
              className="absolute inset-[18%] rounded-full"
              style={{
                background:
                  "radial-gradient(circle at 38% 32%, rgba(233,222,255,0.95) 0%, rgba(167,139,250,0.75) 38%, rgba(109,40,217,0.55) 72%, rgba(76,29,149,0.25) 100%)",
                boxShadow:
                  "0 0 32px 6px rgba(139,92,246,0.4), inset 0 0 24px rgba(255,255,255,0.18)",
              }}
            />
            {/* delicate ring */}
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.1, delay: full ? 1.6 : 0.4 }}
              className="absolute inset-0 rounded-full border border-juris-lavender/25"
              style={{ transform: "rotate(-16deg) scaleY(0.94)" }}
            />
          </motion.div>
        </div>
      )}

      {/* Wordmark + tagline */}
      <div className="relative z-10 mt-2 flex flex-col items-center gap-3 px-8 text-center">
        {wordmark}
        {tagline}
      </div>

      {/* Skip */}
      {showSkip && full && !reduced && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={finish}
          className="absolute bottom-10 rounded-full border border-white/10 bg-white/[0.04] px-5 py-2 text-xs font-medium tracking-[0.2em] text-juris-mist backdrop-blur-md transition-colors hover:text-juris-lavender"
        >
          SKIP
        </motion.button>
      )}
    </div>
  );
}
