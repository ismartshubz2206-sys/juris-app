"use client";

/**
 * The AI Tutor chat — full conversational interface with study modes,
 * subject context, suggested questions, history, errors and retries.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Plus,
  Send,
  Sparkles,
  AlertTriangle,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChatBubble } from "./ChatBubble";
import { HistorySheet } from "./HistorySheet";
import { TypingDots, ModeBadge } from "./shared";
import { useAppStore } from "@/store/app-store";
import { useTutorStore } from "@/store/tutor-store";
import { SUBJECTS, TUTOR_MODES, EXAM_MARKS, SUBJECT_MAP } from "@/lib/subjects";
import { cn } from "@/lib/utils";

export function TutorView() {
  const back = useAppStore((s) => s.back);
  const canGoBack = useAppStore((s) => s.canGoBack);
  const navigateHome = useAppStore((s) => s.navigate);
  const aiStatus = useAppStore((s) => s.aiStatus);
  const tutorPreset = useAppStore((s) => s.tutorPreset);
  const clearTutorPreset = useAppStore((s) => s.clearTutorPreset);

  const {
    loaded,
    conversationId,
    title,
    mode,
    subject,
    marks,
    messages,
    sending,
    error,
    startNew,
    setMode,
    setSubject,
    setMarks,
    send,
    retry,
  } = useTutorStore();

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Apply entry preset (from home shortcuts) once.
  useEffect(() => {
    if (tutorPreset) {
      useTutorStore.getState().applyPreset(tutorPreset);
      clearTutorPreset();
    }
  }, [tutorPreset, clearTutorPreset]);

  // Auto-scroll to the latest message.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [messages.length, sending, error]);

  const modeDef = TUTOR_MODES.find((m) => m.id === mode);
  const suggestions =
    SUBJECT_MAP[subject ?? "general"]?.suggestions ?? SUBJECT_MAP.general.suggestions;
  const locked = conversationId !== null;

  const growInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  };

  const submit = () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    void send(text);
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      {/* ---------- Header ---------- */}
      <header className="pt-safe z-20 flex items-center gap-1.5 border-b border-white/[0.06] bg-[#07050c]/85 px-3 pb-2.5 pt-3 backdrop-blur-xl">
        {canGoBack() ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={back}
            aria-label="Go back"
            className="-ml-1 h-10 w-10 rounded-full text-juris-mist hover:text-foreground"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigateHome("home")}
            aria-label="Go home"
            className="-ml-1 h-10 w-10 rounded-full text-juris-mist hover:text-foreground"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </Button>
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[15px] font-semibold text-foreground">
            {locked ? title : modeDef?.name ?? "AI Tutor"}
          </p>
          <p className="truncate text-[11px] text-juris-mist">
            {modeDef?.name}
            {subject && subject !== "general" ? ` · ${SUBJECT_MAP[subject]?.short}` : ""}
            {mode === "exam" && marks ? ` · ${marks} marks` : ""}
          </p>
        </div>
        <HistorySheet />
        <Button
          variant="ghost"
          size="icon"
          onClick={() => startNew({ mode })}
          aria-label="New conversation"
          className="h-10 w-10 rounded-full text-juris-mist hover:text-juris-lavender"
        >
          <Plus className="h-[18px] w-[18px]" aria-hidden />
        </Button>
      </header>

      {/* ---------- Config (only before the conversation starts) ---------- */}
      {!locked && (
        <div className="border-b border-white/[0.06] bg-[#090613]/70 px-3 py-2.5">
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {TUTOR_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                aria-pressed={mode === m.id}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-all",
                  mode === m.id
                    ? "bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white shadow-[0_2px_14px_-4px_rgba(124,58,237,0.7)]"
                    : "bg-white/[0.05] text-juris-mist hover:bg-white/[0.08] hover:text-[#d9d3ec]"
                )}
              >
                {m.name}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <Select
              value={subject ?? "general"}
              onValueChange={(v) => setSubject(v === "general" ? null : v)}
            >
              <SelectTrigger
                aria-label="Subject"
                className="h-9 flex-1 rounded-full border-white/10 bg-white/[0.04] text-[12.5px] text-[#d9d3ec]"
              >
                <SelectValue placeholder="Subject" />
              </SelectTrigger>
              <SelectContent className="max-h-72 border-white/10 bg-[#131022]">
                {SUBJECTS.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="text-[13px] text-[#d9d3ec]">
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {mode === "exam" && (
              <div className="flex items-center gap-1">
                {EXAM_MARKS.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMarks(m)}
                    aria-pressed={marks === m}
                    className={cn(
                      "h-9 w-9 rounded-full text-[12px] font-semibold transition-all",
                      marks === m
                        ? "bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
                        : "bg-white/[0.05] text-juris-mist hover:bg-white/[0.08]"
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------- Demo-mode banner ---------- */}
      {aiStatus && !aiStatus.configured && !locked && messages.length === 0 && (
        <div className="mx-3 mt-3 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden />
          <p className="text-[11.5px] leading-snug text-amber-200/90">
            AI backend not connected — replies will be clearly-labelled demonstrations. See
            Settings → AI Connection.
          </p>
        </div>
      )}

      {/* ---------- Messages ---------- */}
      <div
        ref={scrollRef}
        className="scroll-thin flex-1 overflow-y-auto px-3 pb-4"
        role="log"
        aria-label="Conversation"
        aria-live="polite"
      >
        {messages.length === 0 && !sending && (
          <div className="animate-fade-in-up mx-auto flex max-w-[380px] flex-col items-center px-2 pt-10 text-center">
            <div
              className="animate-breathe h-16 w-16 rounded-full"
              style={{
                background:
                  "radial-gradient(circle at 36% 30%, rgba(233,222,255,0.9) 0%, rgba(167,139,250,0.65) 42%, rgba(109,40,217,0.4) 75%, transparent 100%)",
                boxShadow: "0 0 26px 5px rgba(139,92,246,0.3)",
              }}
              aria-hidden
            />
            <h2 className="mt-6 font-serif text-[19px] italic text-[#e6e0f8]">
              {mode === "case"
                ? "Which case shall we unwrap?"
                : mode === "exam"
                  ? "What question shall we practise?"
                  : "What shall we learn today?"}
            </h2>
            <p className="mt-2 max-w-[300px] text-[12.5px] leading-relaxed text-juris-mist">
              {modeDef?.hint}. Ask in your own words — there are no silly questions here.
            </p>
            <div className="mt-6 flex w-full flex-col gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setInput(s);
                    inputRef.current?.focus();
                  }}
                  className="glass flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[12.5px] leading-snug text-[#cfc7ea] transition-colors hover:bg-white/[0.06]"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-juris-lavender" aria-hidden />
                  {s}
                </button>
              ))}
            </div>
            {mode === "case" && (
              <p className="mt-4 text-[11px] leading-relaxed text-juris-mist/80">
                JURIS will never invent case facts. If it is unsure of a detail, it will say so.
              </p>
            )}
            {mode === "exam" && (
              <p className="mt-4 text-[11px] leading-relaxed text-juris-mist/80">
                Answer structures are suggestions unless your university's marking scheme says
                otherwise.
              </p>
            )}
          </div>
        )}

        <div className="space-y-4 pt-4">
          {messages.map((m) => (
            <ChatBubble key={m.id} message={m} />
          ))}
          {sending && (
            <div className="flex gap-2.5">
              <div
                className="mt-1.5 block h-7 w-7 shrink-0 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle at 36% 30%, rgba(233,222,255,0.9) 0%, rgba(167,139,250,0.7) 42%, rgba(109,40,217,0.45) 75%, rgba(76,29,149,0.2) 100%)",
                  boxShadow: "0 0 14px 2px rgba(139,92,246,0.35)",
                }}
                aria-hidden
              />
              <div className="glass rounded-2xl rounded-tl-md px-4 py-3">
                <TypingDots />
                <p className="mt-1 pr-8 text-[11.5px] text-juris-mist">
                  {messages.filter((m) => m.role === "user").length === 0
                    ? "Reading your question…"
                    : "Thinking it through…"}
                </p>
              </div>
            </div>
          )}

          {/* Error state with retry */}
          {error && (
            <div className="mx-auto max-w-[340px] rounded-2xl border border-rose-300/20 bg-rose-500/[0.07] p-4 text-center">
              <AlertTriangle className="mx-auto h-5 w-5 text-rose-300" aria-hidden />
              <p className="mt-2 text-[12.5px] leading-relaxed text-rose-100/90">{error}</p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <Button
                  onClick={() => void retry()}
                  size="sm"
                  className="rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Try again
                </Button>
                <Button
                  onClick={() => startNew({ mode })}
                  size="sm"
                  variant="ghost"
                  className="rounded-full text-juris-mist hover:text-foreground"
                >
                  Start over
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---------- Input ---------- */}
      <div className="pb-safe border-t border-white/[0.06] bg-[#07050c]/85 px-3 pb-3 pt-2.5 backdrop-blur-xl">
        <div className="glass-deep flex items-end gap-2 rounded-3xl px-3 py-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value.slice(0, 4000));
              growInput();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder={
              mode === "case"
                ? "Name a case — e.g. Kesavananda Bharati…"
                : mode === "exam"
                  ? "Type the exam question…"
                  : "Ask anything — no question is too small…"
            }
            aria-label="Message your tutor"
            className="scroll-thin max-h-[132px] min-h-[38px] flex-1 resize-none bg-transparent py-2 text-[14px] leading-relaxed text-foreground placeholder:text-juris-mist/60 focus:outline-none"
            disabled={sending}
          />
          <button
            onClick={submit}
            disabled={input.trim().length === 0 || sending}
            aria-label="Send message"
            className={cn(
              "mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all",
              input.trim().length > 0 && !sending
                ? "glow-violet bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white active:scale-95"
                : "bg-white/[0.05] text-juris-mist/40"
            )}
          >
            <Send className="h-[17px] w-[17px] -translate-x-[1px]" aria-hidden />
          </button>
        </div>
        <p className="mt-1.5 hidden px-2 text-[10.5px] text-juris-mist/50 sm:block">
          JURIS is a study companion — for education, not legal advice.
        </p>
      </div>
    </div>
  );
}
