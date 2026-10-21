"use client";

/**
 * The personal welcome message — "A Little Note".
 *
 * First launch: shown as a gate after the boot animation, with a
 * "Let's Begin" button that completes onboarding.
 * Revisit: available any time from the heart icon on the home screen.
 * The text is a fixed, source-controlled constant (src/lib/constants.ts) —
 * it is not editable from anywhere in the app.
 */

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Volume2, VolumeX, Sparkles } from "lucide-react";
import { ParticleCanvas } from "./ParticleCanvas";
import { useAppStore } from "@/store/app-store";
import { ambient } from "@/lib/ambient";
import { DEFAULT_WELCOME_NOTE } from "@/lib/constants";
import { Button } from "@/components/ui/button";

export function WelcomeNote({ firstLaunch }: { firstLaunch?: boolean }) {
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const back = useAppStore((s) => s.back);
  const setGate = useAppStore((s) => s.setGate);
  const reduced = useReducedMotion();
  const [soundOn, setSoundOn] = useState(() => ambient.isPlaying());
  const [began, setBegan] = useState(false);

  const toggleSound = async () => {
    if (ambient.isPlaying()) {
      ambient.stop();
      ambient.setPreference(false);
      setSoundOn(false);
    } else {
      const ok = await ambient.start();
      if (ok) {
        ambient.setPreference(true);
        setSoundOn(true);
      }
    }
  };

  const paragraphs = DEFAULT_WELCOME_NOTE.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  const handleBegin = async () => {
    if (began) return;
    setBegan(true);
    if (firstLaunch) {
      await completeOnboarding();
    } else if (useAppStore.getState().gate === "app") {
      // Revisiting the note as a regular view — return the way we came.
      back();
    } else {
      // Reached via "replay intro" from Settings.
      setGate("app");
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#060410]">
      <ParticleCanvas density={52} />

      {/* soft top glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(30rem 18rem at 50% -6%, rgba(124,58,237,0.14), transparent 60%)",
        }}
      />

      {/* Ambient sound toggle — visible control, off by default */}
      <button
        onClick={toggleSound}
        aria-label={soundOn ? "Turn ambient sound off" : "Turn ambient sound on"}
        aria-pressed={soundOn}
        className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-juris-mist backdrop-blur-md transition-colors hover:text-juris-lavender"
      >
        {soundOn ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
      </button>

      <div className="scroll-thin relative z-10 flex-1 overflow-y-auto px-6 pt-20 pb-10">
        <div className="mx-auto flex max-w-[430px] flex-col items-center">
          {/* glowing heart */}
          <motion.div
            initial={reduced ? undefined : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.1, ease: [0.16, 0.84, 0.44, 1] }}
            className="mb-8 flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/10"
          >
            <Heart
              className="h-7 w-7 fill-rose-400 text-rose-400 glow-heart animate-breathe"
              aria-hidden
            />
          </motion.div>

          <div className="w-full space-y-6 font-serif text-[15.5px] leading-[1.85] text-[#d9d3ec]">
            {paragraphs.map((para, i) => (
              <motion.p
                key={i}
                initial={reduced ? undefined : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: reduced ? 0 : 0.45 + i * 0.22 }}
                className={i === 0 ? "text-[17px] text-[#efeafc]" : undefined}
              >
                {para}
              </motion.p>
            ))}
          </div>

          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: reduced ? 0 : 0.6 + paragraphs.length * 0.22 }}
            className="mt-10 flex w-full flex-col items-center gap-4 pb-8"
          >
            <Button
              onClick={handleBegin}
              disabled={began}
              size="lg"
              className="glow-violet h-13 w-full max-w-[300px] rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] py-5 text-[15px] font-medium text-white transition-transform active:scale-[0.98] hover:from-[#8b5cf6] hover:to-[#a78bfa]"
            >
              <Sparkles className="mr-2 h-4 w-4" aria-hidden />
              {firstLaunch ? "Let's Begin" : "Back to Learning"}
            </Button>
            {!firstLaunch && (
              <button
                onClick={back}
                className="text-xs text-juris-mist underline-offset-4 hover:text-juris-lavender hover:underline"
              >
                or go back
              </button>
            )}
            <p className="text-center font-sans text-[11px] tracking-wide text-juris-mist/70">
              You can revisit this note any time — tap the heart on the home screen.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
