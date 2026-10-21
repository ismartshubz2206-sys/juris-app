"use client";

/**
 * Home dashboard — the calm centre of JURIS.
 */

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Heart,
  Settings2,
  GraduationCap,
  Lightbulb,
  Scale,
  HelpCircle,
  BookMarked,
  ArrowRight,
  ChevronRight,
  Sparkles,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";
import { GlassCard, SectionTitle, ModeBadge } from "./shared";
import { subjectIcon } from "./subject-icons";
import { useAppStore } from "@/store/app-store";
import { useTutorStore } from "@/store/tutor-store";
import { api } from "@/lib/api";
import { SUBJECT_MAP } from "@/lib/subjects";
import { dailyGreeting, type DailyGreeting } from "@/lib/greetings";

interface RecentConversation {
  id: string;
  title: string;
  mode: string;
  subject: string | null;
  updatedAt: string;
}

interface TopicRow {
  id: string;
  status: string;
}

interface QuizRow {
  id: string;
  correct: number;
  total: number;
}

export function HomeView() {
  const navigate = useAppStore((s) => s.navigate);
  const aiStatus = useAppStore((s) => s.aiStatus);
  const subjects = useAppStore((s) => s.subjects);
  const applyTutorPreset = useTutorStore((s) => s.applyPreset);

  const [recent, setRecent] = useState<RecentConversation | null>(null);
  const [topics, setTopics] = useState<TopicRow[] | null>(null);
  const [quizzes, setQuizzes] = useState<QuizRow[] | null>(null);

  const now = useMemo(() => new Date(), []);
  const dateLabel = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  // Personalised, time-aware greeting. Computed from the pure, deterministic
  // greetings module; re-checked at most once a minute and stored only when
  // the day or time band actually changes (no re-render otherwise).
  const [personal, setPersonal] = useState<DailyGreeting>(() => dailyGreeting(new Date()));
  useEffect(() => {
    const tick = () => {
      const next = dailyGreeting(new Date());
      setPersonal((prev) =>
        prev.greeting === next.greeting && prev.subtitle === next.subtitle ? prev : next
      );
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let alive = true;
    void api<{ conversations: RecentConversation[] }>("/api/conversations")
      .then((d) => alive && setRecent(d.conversations[0] ?? null))
      .catch(() => alive && setRecent(null));
    void api<{ topics: TopicRow[] }>("/api/topics")
      .then((d) => alive && setTopics(d.topics))
      .catch(() => alive && setTopics([]));
    void api<{ results: QuizRow[] }>("/api/quizzes")
      .then((d) => alive && setQuizzes(d.results))
      .catch(() => alive && setQuizzes([]));
    return () => {
      alive = false;
    };
  }, []);

  const understood = topics?.filter((t) => t.status === "understood").length ?? 0;
  const learning = topics?.filter((t) => t.status === "learning").length ?? 0;
  const revision = topics?.filter((t) => t.status === "revision").length ?? 0;
  const topicTotal = (topics?.length ?? 0) || (learning + understood + revision);
  const progressPct = topicTotal > 0 ? Math.round((understood / topicTotal) * 100) : 0;

  const openTutor = (mode: string, subject?: string | null, marks?: number | null) => {
    applyTutorPreset({ mode, subject, marks });
    navigate("tutor", { tutorPreset: { mode, subject, marks } });
  };

  const quickActions: {
    icon: LucideIcon;
    title: string;
    desc: string;
    onClick: () => void;
  }[] = [
    {
      icon: Lightbulb,
      title: "Explain a Difficult Topic",
      desc: "Simple, first-time friendly",
      onClick: () => openTutor("explain"),
    },
    {
      icon: GraduationCap,
      title: "Exam Preparation",
      desc: "Answers by marks — 2 to 15",
      onClick: () => openTutor("exam"),
    },
    {
      icon: Scale,
      title: "Case Law Explainer",
      desc: "Facts, ratio & significance",
      onClick: () => openTutor("case"),
    },
    {
      icon: HelpCircle,
      title: "Quiz Me",
      desc: "Gentle practice, instant feedback",
      onClick: () => navigate("quiz"),
    },
  ];

  return (
    <div className="animate-fade-in-up pb-28">
      {/* ---------- Header ---------- */}
      <header className="pt-safe flex items-start justify-between px-1 pb-6 pt-6">
        <div>
          <p className="text-xs tracking-[0.22em] text-juris-mist uppercase">{dateLabel}</p>
          <h1 className="mt-1.5 text-[24px] font-semibold leading-tight tracking-tight text-foreground">
            {personal.greeting}
          </h1>
          <p className="mt-1.5 font-serif text-[13px] italic leading-snug text-juris-mist">
            {personal.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigate("welcome")}
            aria-label="Read the personal note"
            className="glow-heart flex h-11 w-11 items-center justify-center rounded-full border border-rose-300/20 bg-rose-500/10 transition-transform active:scale-95"
          >
            <Heart className="h-5 w-5 fill-rose-400 text-rose-400" aria-hidden />
          </button>
          <button
            onClick={() => navigate("settings")}
            aria-label="Open settings"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-juris-mist transition-colors hover:text-juris-lavender active:scale-95"
          >
            <Settings2 className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      {/* ---------- AI not configured notice ---------- */}
      {aiStatus && !aiStatus.configured && (
        <button
          onClick={() => navigate("settings")}
          className="mb-5 flex w-full items-center gap-3 rounded-2xl border border-amber-300/20 bg-amber-400/[0.07] px-4 py-3 text-left transition-colors hover:bg-amber-400/[0.11]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" aria-hidden />
          <span className="text-[12.5px] leading-snug text-amber-200/90">
            No AI backend connected yet — replies will be clearly-labelled demonstrations.{" "}
            <span className="underline underline-offset-2">Connect a model →</span>
          </span>
        </button>
      )}

      {/* ---------- Primary action ---------- */}
      <motion.button
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08 }}
        onClick={() => openTutor("chat")}
        className="glow-violet group relative block w-full overflow-hidden rounded-3xl border border-juris-lavender/20 bg-gradient-to-br from-[#1b1233]/90 via-[#140d26]/90 to-[#0e0a1d]/90 p-6 text-left backdrop-blur-xl transition-transform active:scale-[0.985]"
        aria-label="Ask your AI tutor"
      >
        <div
          className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full blur-2xl"
          style={{
            background:
              "radial-gradient(circle, rgba(139,92,246,0.35) 0%, rgba(124,58,237,0.12) 55%, transparent 70%)",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-juris-lavender" aria-hidden />
            <span className="text-[11px] font-medium uppercase tracking-[0.24em] text-juris-lavender/90">
              Your tutor is here
            </span>
          </div>
          <h2 className="mt-3 text-[22px] font-semibold tracking-tight text-foreground">
            Ask Your AI Tutor
          </h2>
          <p className="mt-1.5 max-w-[260px] text-[13px] leading-relaxed text-juris-mist">
            Patient explanations for difficult subjects — in simple English, one step at a time.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-4 py-2 text-[12.5px] font-medium text-juris-lavender transition-colors group-hover:bg-white/[0.08]">
            Start a conversation
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
        {/* mini orb */}
        <div
          className="animate-breathe pointer-events-none absolute right-5 top-1/2 hidden h-20 w-20 -translate-y-1/2 rounded-full sm:block"
          style={{
            background:
              "radial-gradient(circle at 36% 32%, rgba(233,222,255,0.9) 0%, rgba(167,139,250,0.6) 40%, rgba(109,40,217,0.4) 75%, transparent 100%)",
            boxShadow: "0 0 28px 4px rgba(139,92,246,0.35)",
            transform: "translateY(-50%) rotate(-14deg) scaleY(0.92)",
          }}
          aria-hidden
        />
      </motion.button>

      {/* ---------- Continue learning ---------- */}
      <div className="mt-8">
        <SectionTitle
          action={
            recent ? (
              <button
                onClick={() => navigate("tutor")}
                className="text-[12px] font-medium text-juris-lavender hover:underline"
              >
                All conversations
              </button>
            ) : undefined
          }
        >
          Continue Learning
        </SectionTitle>
        {recent ? (
          <button
            onClick={() => {
              void useTutorStore.getState().loadConversation(recent.id);
              navigate("tutor");
            }}
            className="glass flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left transition-colors hover:bg-white/[0.05]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent">
              <BookMarked className="h-5 w-5 text-juris-lavender" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium text-foreground">{recent.title}</p>
              <p className="mt-0.5 text-[12px] text-juris-mist">
                {SUBJECT_MAP[recent.subject ?? "general"]?.short ?? "General"} ·{" "}
                {new Date(recent.updatedAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-juris-mist" aria-hidden />
          </button>
        ) : (
          <button
            onClick={() => openTutor("chat")}
            className="glass flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left transition-colors hover:bg-white/[0.05]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent">
              <BookMarked className="h-5 w-5 text-juris-lavender" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium text-foreground">
                Begin your first conversation
              </p>
              <p className="mt-0.5 text-[12px] text-juris-mist">
                A gentle place to start — ask anything
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-juris-mist" aria-hidden />
          </button>
        )}
      </div>

      {/* ---------- Quick actions ---------- */}
      <div className="mt-8">
        <SectionTitle>Study Modes</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          {quickActions.map((a, i) => (
            <motion.button
              key={a.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.12 + i * 0.06 }}
              onClick={a.onClick}
              className="glass flex flex-col gap-3 rounded-2xl p-4 text-left transition-all hover:bg-white/[0.05] active:scale-[0.97]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
                <a.icon className="h-[18px] w-[18px] text-juris-lavender" aria-hidden />
              </span>
              <span>
                <span className="block text-[13.5px] font-medium leading-tight text-foreground">
                  {a.title}
                </span>
                <span className="mt-1 block text-[11.5px] leading-snug text-juris-mist">{a.desc}</span>
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* ---------- My subjects ---------- */}
      <div className="mt-8">
        <SectionTitle
          action={
            <button
              onClick={() => navigate("subjects")}
              className="text-[12px] font-medium text-juris-lavender hover:underline"
            >
              {subjects.length > 0 ? "Manage" : "Choose subjects"}
            </button>
          }
        >
          My Subjects
        </SectionTitle>
        {subjects.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {subjects.slice(0, 8).map((id) => {
              const Icon = subjectIcon(id);
              const def = SUBJECT_MAP[id];
              return (
                <button
                  key={id}
                  onClick={() => openTutor("chat", id)}
                  className="glass flex items-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] font-medium text-[#d9d3ec] transition-colors hover:bg-white/[0.06] active:scale-95"
                >
                  <Icon className="h-3.5 w-3.5 text-juris-lavender" aria-hidden />
                  {def?.short ?? id}
                </button>
              );
            })}
            {subjects.length > 8 && (
              <button
                onClick={() => navigate("subjects")}
                className="rounded-full border border-dashed border-white/15 px-3.5 py-2 text-[12.5px] text-juris-mist"
              >
                +{subjects.length - 8} more
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={() => navigate("subjects")}
            className="glass flex w-full items-center justify-between rounded-2xl px-4 py-4 text-left transition-colors hover:bg-white/[0.05]"
          >
            <div>
              <p className="text-[14px] font-medium text-foreground">Choose your subjects</p>
              <p className="mt-0.5 text-[12px] text-juris-mist">
                Constitutional, Contracts, Torts, and 16 more
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-juris-mist" aria-hidden />
          </button>
        )}
      </div>

      {/* ---------- Progress summary ---------- */}
      <div className="mt-8">
        <SectionTitle
          action={
            <button
              onClick={() => navigate("progress")}
              className="text-[12px] font-medium text-juris-lavender hover:underline"
            >
              Details
            </button>
          }
        >
          Your Progress
        </SectionTitle>
        <GlassCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] text-juris-mist">Topics understood</p>
              <p className="mt-0.5 text-[24px] font-semibold text-foreground">
                {understood}
                <span className="text-[14px] font-normal text-juris-mist">
                  {" "}
                  / {topicTotal || "—"}
                </span>
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5 text-right">
              <ModeBadge tone="mist">{learning} learning</ModeBadge>
              <ModeBadge tone="mist">{revision} to revise</ModeBadge>
              <ModeBadge tone="mist">
                {quizzes?.length ?? 0} quiz{quizzes?.length === 1 ? "" : "zes"}
              </ModeBadge>
            </div>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#c4b5fd] transition-all duration-700"
              style={{ width: `${Math.max(progressPct, 3)}%` }}
            />
          </div>
          <p className="mt-2.5 text-[11.5px] text-juris-mist">
            {topicTotal === 0
              ? "Mark topics as understood in Progress to see them here."
              : "Gentle progress — understanding matters more than speed."}
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
