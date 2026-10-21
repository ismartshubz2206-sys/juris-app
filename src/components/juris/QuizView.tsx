"use client";

/**
 * Quiz Me — AI-generated multiple-choice practice with immediate,
 * kind feedback. Results are saved automatically (when live AI is used).
 */

import {
  CheckCircle2,
  XCircle,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Trophy,
  FlaskConical,
  ListChecks,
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
import { PageHeader, PageWrap, ModeBadge, GlassCard } from "./shared";
import { useQuizStore } from "@/store/quiz-store";
import { useAppStore } from "@/store/app-store";
import { SUBJECTS, SUBJECT_MAP } from "@/lib/subjects";
import { cn } from "@/lib/utils";

const DIFFICULTIES = [
  { id: "gentle", label: "Gentle" },
  { id: "moderate", label: "Moderate" },
  { id: "challenging", label: "Challenging" },
] as const;

export function QuizView() {
  const back = useAppStore((s) => s.back);
  const q = useQuizStore();

  if (q.phase === "loading") {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-6 px-8">
        <div
          className="animate-breathe h-20 w-20 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 36% 30%, rgba(233,222,255,0.9) 0%, rgba(167,139,250,0.65) 42%, rgba(109,40,217,0.4) 75%, transparent 100%)",
            boxShadow: "0 0 34px 6px rgba(139,92,246,0.3)",
          }}
          aria-hidden
        />
        <div className="text-center">
          <p className="font-serif text-[17px] italic text-[#e6e0f8]">
            Composing your questions…
          </p>
          <p className="mt-1.5 text-[12px] text-juris-mist">
            {SUBJECT_MAP[q.config.subject]?.name ?? "General"}
            {q.config.topic ? ` · ${q.config.topic}` : ""}
          </p>
          <div className="shimmer-line mx-auto mt-5 h-1 w-40 rounded-full" />
        </div>
        <button
          onClick={q.reset}
          className="rounded-full border border-white/10 bg-white/[0.04] px-5 py-2 text-xs font-medium tracking-wide text-juris-mist transition-colors hover:text-juris-lavender"
        >
          Cancel
        </button>
      </div>
    );
  }

  if (q.phase === "error") {
    return (
      <PageWrap>
        <PageHeader title="Quiz" onBack={back} />
        <div className="mx-auto mt-10 max-w-[340px] rounded-2xl border border-rose-300/20 bg-rose-500/[0.07] p-6 text-center">
          <p className="text-[13px] leading-relaxed text-rose-100/90">{q.error}</p>
          <Button
            onClick={() => q.reset()}
            className="mt-4 rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
          >
            <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden />
            Try again
          </Button>
        </div>
      </PageWrap>
    );
  }

  /* ------------------------------- SETUP ------------------------------- */
  if (q.phase === "setup") {
    return (
      <PageWrap>
        <PageHeader title="Quiz Me" subtitle="Gentle practice, instant feedback" onBack={back} />

        <GlassCard className="p-4">
          <label className="mb-1.5 block text-[12px] font-medium uppercase tracking-wider text-juris-mist">
            Subject
          </label>
          <Select value={q.config.subject} onValueChange={(v) => q.updateConfig({ subject: v })}>
            <SelectTrigger
              aria-label="Quiz subject"
              className="h-11 rounded-xl border-white/10 bg-white/[0.04] text-[14px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72 border-white/10 bg-[#131022]">
              {SUBJECTS.map((s) => (
                <SelectItem key={s.id} value={s.id} className="text-[13px]">
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <label className="mb-1.5 mt-4 block text-[12px] font-medium uppercase tracking-wider text-juris-mist">
            Topic <span className="normal-case tracking-normal">(optional)</span>
          </label>
          <Input
            value={q.config.topic}
            onChange={(e) => q.updateConfig({ topic: e.target.value.slice(0, 120) })}
            placeholder="e.g. Basic Structure, Consideration, Bail…"
            aria-label="Quiz topic"
            className="h-11 rounded-xl border-white/10 bg-white/[0.04] text-[14px] placeholder:text-juris-mist/60"
          />

          <label className="mb-1.5 mt-4 block text-[12px] font-medium uppercase tracking-wider text-juris-mist">
            Questions
          </label>
          <div className="flex gap-2">
            {[3, 5, 8, 10].map((n) => (
              <button
                key={n}
                onClick={() => q.updateConfig({ count: n })}
                aria-pressed={q.config.count === n}
                className={cn(
                  "h-10 flex-1 rounded-xl text-[13px] font-medium transition-all",
                  q.config.count === n
                    ? "bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
                    : "bg-white/[0.05] text-juris-mist hover:bg-white/[0.08]"
                )}
              >
                {n}
              </button>
            ))}
          </div>

          <label className="mb-1.5 mt-4 block text-[12px] font-medium uppercase tracking-wider text-juris-mist">
            Difficulty
          </label>
          <div className="flex gap-2">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                onClick={() => q.updateConfig({ difficulty: d.id })}
                aria-pressed={q.config.difficulty === d.id}
                className={cn(
                  "h-10 flex-1 rounded-xl text-[12.5px] font-medium transition-all",
                  q.config.difficulty === d.id
                    ? "bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
                    : "bg-white/[0.05] text-juris-mist hover:bg-white/[0.08]"
                )}
              >
                {d.label}
              </button>
            ))}
          </div>

          <Button
            onClick={() => void q.start()}
            className="glow-violet mt-6 h-12 w-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-[15px] font-medium text-white active:scale-[0.98]"
          >
            <Sparkles className="mr-2 h-4 w-4" aria-hidden />
            Start quiz
          </Button>
        </GlassCard>

        <p className="mt-4 px-2 text-center text-[11.5px] leading-relaxed text-juris-mist/80">
          JURIS won't invent provisions or case law for questions. If a quiz question ever looks
          wrong, trust your textbook and tell the tutor.
        </p>
      </PageWrap>
    );
  }

  /* ------------------------------- RESULTS ------------------------------ */
  if (q.phase === "results") {
    const total = q.questions.length;
    const correct = q.answers.reduce<number>(
      (acc, a, i) => (acc ?? 0) + (a === q.questions[i].answerIndex ? 1 : 0),
      0
    );
    const pct = Math.round((correct / total) * 100);
    const missed = correct < total;

    const message =
      pct === 100
        ? "Perfect — beautifully done. 🫶"
        : pct >= 70
          ? "Strong work. A little polish and it's yours."
          : pct >= 40
            ? "A solid start — every attempt is progress."
            : "This topic wants another visit — gently, later.";

    return (
      <PageWrap>
        <PageHeader title="Quiz Results" onBack={back} />
        <GlassCard className="p-6 text-center">
          <Trophy
            className={cn("mx-auto h-7 w-7", pct >= 70 ? "text-amber-300" : "text-juris-lavender")}
            aria-hidden
          />
          <div className="mt-3 flex items-baseline justify-center gap-1">
            <span className="text-[42px] font-semibold leading-none text-foreground">{correct}</span>
            <span className="text-[20px] text-juris-mist">/ {total}</span>
          </div>
          <p className="mt-2 font-serif text-[15px] italic text-[#d9d3ec]">{message}</p>
          <div className="mx-auto mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#c4b5fd]"
              style={{ width: `${Math.max(pct, 3)}%` }}
            />
          </div>
          {!q.demo && (
            <p className="mt-3 text-[11px] text-juris-mist">
              {q.savedOk === false ? "Couldn't save this result." : "Result saved to your progress."}
            </p>
          )}
          {q.demo && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400/10 px-3 py-1 text-[10.5px] font-medium uppercase tracking-wider text-amber-200/90">
              <FlaskConical className="h-3 w-3" aria-hidden />
              Demonstration quiz — not live AI
            </div>
          )}
        </GlassCard>

        <div className="mt-6">
          <h3 className="px-1 pb-2 text-[12px] font-medium uppercase tracking-[0.18em] text-juris-mist">
            Review
          </h3>
          <div className="space-y-2.5">
            {q.questions.map((question, i) => {
              const wasRight = q.answers[i] === question.answerIndex;
              return (
                <GlassCard key={i} className="p-4">
                  <div className="flex items-start gap-2.5">
                    {wasRight ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden />
                    )}
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium leading-snug text-foreground">
                        {question.question}
                      </p>
                      {!wasRight && (
                        <p className="mt-1.5 text-[12px] text-juris-mist">
                          Correct answer:{" "}
                          <span className="text-juris-lavender">
                            {question.options[question.answerIndex]}
                          </span>
                        </p>
                      )}
                      <p className="mt-1.5 text-[12px] leading-relaxed text-juris-mist/90">
                        {question.explanation}
                      </p>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex gap-2.5">
          {missed && (
            <Button
              onClick={q.retryMissed}
              className="glow-violet h-12 flex-1 rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-[14px] text-white"
            >
              <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden />
              Retry the missed ones
            </Button>
          )}
          <Button
            onClick={q.reset}
            variant={missed ? "outline" : "default"}
            className={cn(
              "h-12 flex-1 rounded-full text-[14px]",
              missed
                ? "border-white/15 bg-transparent text-[#d9d3ec]"
                : "glow-violet bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
            )}
          >
            <ListChecks className="mr-1.5 h-4 w-4" aria-hidden />
            New quiz
          </Button>
        </div>
      </PageWrap>
    );
  }

  /* ------------------------------- ACTIVE ------------------------------- */
  const question = q.questions[q.current];
  const chosen = q.answers[q.current];
  const letter = ["A", "B", "C", "D"];

  return (
    <PageWrap>
      <PageHeader
        title={`Question ${q.current + 1} of ${q.questions.length}`}
        subtitle={`${SUBJECT_MAP[q.config.subject]?.name ?? "General"}${
          q.config.topic ? ` · ${q.config.topic}` : ""
        }`}
        onBack={back}
      />

      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#c4b5fd] transition-all duration-500"
          style={{ width: `${((q.current + (q.revealed ? 1 : 0)) / q.questions.length) * 100}%` }}
        />
      </div>

      {q.demo && (
        <div className="mb-3 flex justify-center">
          <ModeBadge tone="rose">
            <FlaskConical className="mr-1 h-3 w-3" aria-hidden />
            Demonstration quiz
          </ModeBadge>
        </div>
      )}

      <GlassCard className="p-5">
        <p className="text-[15.5px] font-medium leading-relaxed text-foreground">
          {question.question}
        </p>
        <div className="mt-4 space-y-2">
          {question.options.map((opt, i) => {
            const isChosen = chosen === i;
            const isCorrect = question.answerIndex === i;
            const revealed = q.revealed;
            return (
              <button
                key={i}
                onClick={() => q.select(i)}
                disabled={revealed}
                aria-label={`Option ${letter[i]}: ${opt}`}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-[13.5px] leading-snug transition-all",
                  !revealed &&
                    "border-white/[0.08] bg-white/[0.03] text-[#d9d3ec] hover:border-juris-lavender/30 hover:bg-white/[0.06] active:scale-[0.98]",
                  revealed && isCorrect &&
                    "border-emerald-300/40 bg-emerald-400/10 text-emerald-100",
                  revealed && isChosen && !isCorrect &&
                    "border-rose-300/40 bg-rose-400/10 text-rose-100",
                  revealed && !isChosen && !isCorrect &&
                    "border-white/[0.06] bg-white/[0.02] text-juris-mist/70"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    revealed && isCorrect
                      ? "bg-emerald-400/20 text-emerald-200"
                      : revealed && isChosen
                        ? "bg-rose-400/20 text-rose-200"
                        : "bg-white/[0.07] text-juris-mist"
                  )}
                >
                  {letter[i]}
                </span>
                {opt}
                {revealed && isCorrect && (
                  <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-300" aria-hidden />
                )}
                {revealed && isChosen && !isCorrect && (
                  <XCircle className="ml-auto h-4 w-4 shrink-0 text-rose-300" aria-hidden />
                )}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {q.revealed && (
        <div className="animate-fade-in-up mt-3">
          <GlassCard className="border-juris-lavender/20 p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-juris-lavender/80">
              {chosen === question.answerIndex ? "Exactly right" : "Not quite — and that's okay"}
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#d3cdea]">
              {question.explanation}
            </p>
          </GlassCard>
          <Button
            onClick={q.next}
            className="glow-violet mt-3 h-12 w-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-[14.5px] text-white active:scale-[0.98]"
          >
            {q.current + 1 === q.questions.length ? "See results" : "Next question"}
            <ChevronRight className="ml-1 h-4 w-4" aria-hidden />
          </Button>
        </div>
      )}
    </PageWrap>
  );
}
