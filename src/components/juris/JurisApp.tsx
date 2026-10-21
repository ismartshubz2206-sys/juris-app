"use client";

/**
 * JURIS application shell.
 *
 * The whole app lives on the "/" route as a client-side experience:
 *   gate: boot → (welcome on first launch) → app
 *   app:   view router + bottom navigation, with Android back-button support.
 */

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { House, GraduationCap, HelpCircle, TrendingUp, Settings2 } from "lucide-react";
import { BootAnimation } from "./BootAnimation";
import { WelcomeNote } from "./WelcomeNote";
import { HomeView } from "./HomeView";
import { TutorView } from "./TutorView";
import { SubjectsView } from "./SubjectsView";
import { QuizView } from "./QuizView";
import { ProgressView } from "./ProgressView";
import { NotesView } from "./NotesView";
import { SettingsView } from "./SettingsView";
import { useAppStore, type View } from "@/store/app-store";
import { ambient } from "@/lib/ambient";
import { cn } from "@/lib/utils";

const NAV: { view: View; label: string; icon: typeof House }[] = [
  { view: "home", label: "Home", icon: House },
  { view: "tutor", label: "Tutor", icon: GraduationCap },
  { view: "quiz", label: "Quiz", icon: HelpCircle },
  { view: "progress", label: "Progress", icon: TrendingUp },
  { view: "settings", label: "Settings", icon: Settings2 },
];

function BottomNav() {
  const view = useAppStore((s) => s.view);
  const navigate = useAppStore((s) => s.navigate);

  return (
    <nav
      aria-label="Main navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] px-3 pb-3"
    >
      <div className="glass-deep flex items-stretch justify-around rounded-[26px] px-1.5 py-1.5 shadow-[0_-8px_32px_-12px_rgba(0,0,0,0.7)]">
        {NAV.map((item) => {
          const active = view === item.view;
          const Icon = item.icon;
          return (
            <button
              key={item.view}
              onClick={() => navigate(item.view)}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-w-[56px] flex-col items-center gap-1 rounded-3xl px-2 py-2 transition-colors",
                active ? "text-juris-lavender" : "text-juris-mist hover:text-[#d9d3ec]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-dot"
                  className="absolute -top-[3px] h-[3px] w-6 rounded-full bg-gradient-to-r from-[#7c3aed] to-[#c4b5fd]"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <Icon className="h-[19px] w-[19px]" aria-hidden />
              <span className="text-[9.5px] font-medium tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function CurrentView() {
  const view = useAppStore((s) => s.view);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={view}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.22, ease: [0.21, 0.47, 0.32, 0.98] }}
        className="min-h-[100dvh]"
      >
        {view === "home" && <HomeView />}
        {view === "tutor" && <TutorView />}
        {view === "subjects" && <SubjectsView />}
        {view === "quiz" && <QuizView />}
        {view === "progress" && <ProgressView />}
        {view === "notes" && <NotesView />}
        {view === "settings" && <SettingsView />}
        {view === "welcome" && (
          <div className="h-[100dvh]">
            <WelcomeNote />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

export default function JurisApp() {
  const hydrated = useAppStore((s) => s.hydrated);
  const gate = useAppStore((s) => s.gate);
  const onboarded = useAppStore((s) => s.onboarded);
  const view = useAppStore((s) => s.view);
  const hydrate = useAppStore((s) => s.hydrate);
  const finishBoot = useAppStore((s) => s.finishBoot);

  // Boot the app state.
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Service worker (PWA installability & offline shell).
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // Android hardware/browser back button → in-app back navigation.
  useEffect(() => {
    const onPop = () => {
      const s = useAppStore.getState();
      if (s.gate !== "app") return;
      if (s.stack.length > 1) {
        s.back();
      } else if (s.view !== "home") {
        // A root view was reached via history; return to the app's home.
        useAppStore.setState({ view: "home", stack: ["home"] });
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Apply the stored ambient-sound preference (off by default).
  useEffect(() => {
    const onFirstGesture = () => {
      ambient.applyPreference();
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
    window.addEventListener("pointerdown", onFirstGesture, { once: true });
    window.addEventListener("keydown", onFirstGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
  }, []);

  // Reflect the current view on document title for a native-like feel.
  useEffect(() => {
    if (gate !== "app") return;
    const titles: Record<View, string> = {
      home: "JURIS — Home",
      tutor: "JURIS — AI Tutor",
      subjects: "JURIS — Subjects",
      quiz: "JURIS — Quiz",
      progress: "JURIS — Progress",
      notes: "JURIS — Notes",
      settings: "JURIS — Settings",
      welcome: "JURIS — A Little Note",
    };
    document.title = titles[view] ?? "JURIS";
  }, [gate, view]);

  if (!hydrated) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#040308]">
        <div
          className="animate-breathe h-14 w-14 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 36% 30%, rgba(233,222,255,0.9) 0%, rgba(167,139,250,0.6) 42%, rgba(109,40,217,0.35) 75%, transparent 100%)",
          }}
          aria-hidden
        />
        <span className="sr-only">JURIS is waking up…</span>
      </div>
    );
  }

  if (gate === "boot" || gate === "splash") {
    return <BootAnimation full={gate === "boot"} onFinish={finishBoot} />;
  }

  if (gate === "welcome") {
    return <WelcomeNote firstLaunch={!onboarded} />;
  }

  return (
    <div className="relative min-h-[100dvh]">
      <div className="aurora" aria-hidden />
      <div className="aurora-veil" aria-hidden />
      <div className="mx-auto w-full max-w-[480px] px-4">
        <CurrentView />
      </div>
      {view !== "tutor" && view !== "welcome" && <BottomNav />}
    </div>
  );
}
