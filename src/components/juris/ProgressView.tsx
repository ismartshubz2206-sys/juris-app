"use client";

/**
 * Study progress — a lightweight, honest tracker.
 * Topics are marked by the student herself; nothing is auto-assumed.
 */

import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  CircleDot,
  CheckCircle2,
  RotateCw,
  Trophy,
  StickyNote,
  ChevronRight,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader, PageWrap, GlassCard, SectionTitle, EmptyState, ModeBadge } from "./shared";
import { useAppStore } from "@/store/app-store";
import { api } from "@/lib/api";
import { SUBJECTS, SUBJECT_MAP } from "@/lib/subjects";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface TopicRow {
  id: string;
  subject: string;
  title: string;
  status: string;
  updatedAt: string;
}

interface QuizRow {
  id: string;
  subject: string | null;
  topic: string | null;
  correct: number;
  total: number;
  createdAt: string;
}

const STATUS_ORDER = ["learning", "understood", "revision"] as const;

const STATUS_META: Record<string, { label: string; icon: typeof CircleDot; classes: string }> = {
  learning: {
    label: "Learning",
    icon: CircleDot,
    classes: "text-juris-lavender bg-accent",
  },
  understood: {
    label: "Understood",
    icon: CheckCircle2,
    classes: "text-emerald-300 bg-emerald-400/10",
  },
  revision: {
    label: "Needs revision",
    icon: RotateCw,
    classes: "text-amber-300 bg-amber-400/10",
  },
};

export function ProgressView() {
  const back = useAppStore((s) => s.back);
  const navigate = useAppStore((s) => s.navigate);
  const { toast } = useToast();

  const [topics, setTopics] = useState<TopicRow[] | null>(null);
  const [quizzes, setQuizzes] = useState<QuizRow[] | null>(null);
  const [newSubject, setNewSubject] = useState("constitutional");
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);

  const load = async () => {
    try {
      const t = await api<{ topics: TopicRow[] }>("/api/topics");
      setTopics(t.topics);
    } catch {
      setTopics([]);
    }
    try {
      const r = await api<{ results: QuizRow[] }>("/api/quizzes");
      setQuizzes(r.results);
    } catch {
      setQuizzes([]);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const addTopic = async () => {
    const title = newTitle.trim();
    if (title.length < 2) {
      toast({ title: "Give the topic a name first." });
      return;
    }
    setAdding(true);
    try {
      await api("/api/topics", {
        method: "POST",
        body: { subject: newSubject, title },
      });
      setNewTitle("");
      await load();
      toast({ title: "Topic added ♥", duration: 1800 });
    } catch {
      toast({ title: "Couldn't add the topic. Please try again.", variant: "destructive" });
    } finally {
      setAdding(false);
    }
  };

  const cycleStatus = async (topic: TopicRow) => {
    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(topic.status as "learning") + 1) % 3];
    setTopics((ts) => (ts ?? []).map((t) => (t.id === topic.id ? { ...t, status: next } : t)));
    try {
      await api("/api/topics", { method: "PATCH", body: { id: topic.id, status: next } });
    } catch {
      setTopics((ts) => (ts ?? []).map((t) => (t.id === topic.id ? { ...t, status: topic.status } : t)));
      toast({ title: "Couldn't update. Please try again.", variant: "destructive" });
    }
  };

  const removeTopic = async (id: string) => {
    setTopics((ts) => (ts ?? []).filter((t) => t.id !== id));
    try {
      await api(`/api/topics?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      void load();
    }
  };

  const understood = topics?.filter((t) => t.status === "understood").length ?? 0;
  const learning = topics?.filter((t) => t.status === "learning").length ?? 0;
  const revision = topics?.filter((t) => t.status === "revision").length ?? 0;

  return (
    <PageWrap>
      <PageHeader title="My Progress" subtitle="Understanding first, one topic at a time" onBack={back} />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Understood", value: understood, tone: "text-emerald-300" },
          { label: "Learning", value: learning, tone: "text-juris-lavender" },
          { label: "To revise", value: revision, tone: "text-amber-300" },
        ].map((s) => (
          <GlassCard key={s.label} className="p-3.5 text-center">
            <p className={cn("text-[22px] font-semibold leading-none", s.tone)}>{s.value}</p>
            <p className="mt-1.5 text-[11px] text-juris-mist">{s.label}</p>
          </GlassCard>
        ))}
      </div>

      {/* Add topic */}
      <div className="mt-7">
        <SectionTitle>Add a Topic</SectionTitle>
        <GlassCard className="p-4">
          <div className="flex gap-2">
            <Select value={newSubject} onValueChange={setNewSubject}>
              <SelectTrigger
                aria-label="Subject for the new topic"
                className="h-11 w-[150px] shrink-0 rounded-xl border-white/10 bg-white/[0.04] text-[13px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-64 border-white/10 bg-[#131022]">
                {SUBJECTS.filter((s) => s.id !== "general").map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-[13px]">
                    {s.short}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value.slice(0, 120))}
              onKeyDown={(e) => e.key === "Enter" && void addTopic()}
              placeholder="e.g. Basic Structure doctrine"
              aria-label="Topic name"
              className="h-11 rounded-xl border-white/10 bg-white/[0.04] text-[13.5px] placeholder:text-juris-mist/60"
            />
            <Button
              onClick={() => void addTopic()}
              disabled={adding}
              aria-label="Add topic"
              className="h-11 w-11 shrink-0 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
            >
              <Plus className="h-5 w-5" aria-hidden />
            </Button>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-juris-mist/80">
            Only you decide when a topic is understood — JURIS never assumes it just because you
            opened something.
          </p>
        </GlassCard>
      </div>

      {/* Topic list */}
      <div className="mt-7">
        <SectionTitle>Topics</SectionTitle>
        {topics === null ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="shimmer-line h-14 rounded-xl" />
            ))}
          </div>
        ) : topics.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No topics yet"
            body="Add the topics you're studying and mark them as you go. This little list will grow with you."
          />
        ) : (
          <div className="space-y-2">
            {topics.map((t) => {
              const meta = STATUS_META[t.status] ?? STATUS_META.learning;
              const Icon = meta.icon;
              return (
                <GlassCard key={t.id} className="flex items-center gap-3 p-3.5">
                  <button
                    onClick={() => void cycleStatus(t)}
                    aria-label={`Mark ${t.title} — currently ${meta.label.toLowerCase()}. Tap to change.`}
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90",
                      meta.classes
                    )}
                  >
                    <Icon className="h-[17px] w-[17px]" aria-hidden />
                  </button>
                  <button
                    onClick={() => void cycleStatus(t)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-[13.5px] font-medium text-foreground">{t.title}</p>
                    <p className="mt-0.5 text-[11px] text-juris-mist">
                      {SUBJECT_MAP[t.subject]?.short ?? t.subject} · {meta.label}
                    </p>
                  </button>
                  <button
                    onClick={() => void removeTopic(t.id)}
                    aria-label={`Remove topic ${t.title}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-juris-mist/50 transition-colors hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Quiz history */}
      <div className="mt-7">
        <SectionTitle>Quiz History</SectionTitle>
        {quizzes === null ? (
          <div className="shimmer-line h-14 rounded-xl" />
        ) : quizzes.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No quizzes yet"
            body="When you take a quiz, your gentle results will appear here."
          />
        ) : (
          <div className="space-y-2">
            {quizzes.slice(0, 8).map((r) => {
              const pct = Math.round((r.correct / r.total) * 100);
              return (
                <GlassCard key={r.id} className="flex items-center gap-3 p-3.5">
                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                    <svg viewBox="0 0 36 36" className="h-10 w-10 -rotate-90">
                      <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                      <circle
                        cx="18"
                        cy="18"
                        r="15.5"
                        fill="none"
                        stroke="url(#quizGrad)"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={`${(pct / 100) * 97.4} 97.4`}
                      />
                      <defs>
                        <linearGradient id="quizGrad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#7c3aed" />
                          <stop offset="100%" stopColor="#c4b5fd" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span className="absolute text-[10px] font-semibold text-foreground">{pct}%</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {r.topic || SUBJECT_MAP[r.subject ?? "general"]?.name || "Quiz"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-juris-mist">
                      {r.correct}/{r.total} correct ·{" "}
                      {new Date(r.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Notes entry */}
      <button
        onClick={() => navigate("notes")}
        className="glass mt-7 flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left transition-colors hover:bg-white/[0.05]"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent">
          <StickyNote className="h-5 w-5 text-juris-lavender" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium text-foreground">Saved & Notes</p>
          <p className="mt-0.5 text-[12px] text-juris-mist">
            Explanations you saved and notes you wrote
          </p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-juris-mist" aria-hidden />
      </button>
    </PageWrap>
  );
}
