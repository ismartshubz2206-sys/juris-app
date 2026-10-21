"use client";

/**
 * Quiz state — setup → loading → active (question by question with
 * immediate feedback) → results. Results are saved automatically.
 */

import { create } from "zustand";
import { api, friendlyError } from "@/lib/api";

export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  topic: string;
}

type Phase = "setup" | "loading" | "active" | "results" | "error";

interface QuizConfig {
  subject: string;
  topic: string;
  count: number;
  difficulty: "gentle" | "moderate" | "challenging";
}

interface QuizState {
  phase: Phase;
  config: QuizConfig;
  questions: QuizQuestion[];
  demo: boolean;
  current: number;
  /** selected option index per question */
  answers: (number | null)[];
  /** whether the answer has been revealed for the current question */
  revealed: boolean;
  error: string | null;
  savedOk: boolean;

  updateConfig: (patch: Partial<QuizConfig>) => void;
  start: () => Promise<void>;
  select: (index: number) => void;
  next: () => void;
  retryMissed: () => void;
  restart: () => void;
  reset: () => void;
}

const DEFAULT_CONFIG: QuizConfig = {
  subject: "general",
  topic: "",
  count: 5,
  difficulty: "moderate",
};

export const useQuizStore = create<QuizState>((set, get) => ({
  phase: "setup",
  config: DEFAULT_CONFIG,
  questions: [],
  demo: false,
  current: 0,
  answers: [],
  revealed: false,
  error: null,
  savedOk: false,

  updateConfig: (patch) => set((s) => ({ config: { ...s.config, ...patch } })),

  start: async () => {
    const { config } = get();
    if (!config.topic.trim() && config.subject === "general") {
      set({ error: "Pick a subject or type a topic so the tutor knows what to ask about." });
      return;
    }
    set({ phase: "loading", error: null, questions: [], demo: false });
    try {
      const res = await api<{ questions: QuizQuestion[]; demo: boolean }>("/api/quiz", {
        method: "POST",
        timeoutMs: 120_000,
        body: {
          subject: config.subject,
          topic: config.topic.trim(),
          count: config.count,
          difficulty: config.difficulty,
        },
      });
      set({
        phase: "active",
        questions: res.questions,
        demo: res.demo,
        current: 0,
        answers: res.questions.map(() => null),
        revealed: false,
        savedOk: false,
      });
    } catch (err) {
      set({ phase: "error", error: friendlyError(err) });
    }
  },

  select: (index) => {
    const { revealed, current, answers } = get();
    if (revealed) return;
    const next = [...answers];
    next[current] = index;
    set({ answers: next, revealed: true });
  },

  next: () => {
    const { current, questions, answers, config, demo } = get();
    if (current + 1 < questions.length) {
      set({ current: current + 1, revealed: false });
      return;
    }
    // Finished — show results and persist them.
    const correct = answers.reduce<number>(
      (acc, a, i) => (acc ?? 0) + (a === questions[i].answerIndex ? 1 : 0),
      0
    );
    set({ phase: "results" });

    if (!demo) {
      void api("/api/quizzes", {
        method: "POST",
        body: {
          subject: config.subject,
          topic: config.topic.trim(),
          total: questions.length,
          correct,
        },
      })
        .then(() => set({ savedOk: true }))
        .catch(() => set({ savedOk: false }));
    }
  },

  retryMissed: () => {
    const { questions, answers } = get();
    const missed = questions.filter((q, i) => answers[i] !== q.answerIndex);
    if (missed.length === 0) {
      get().restart();
      return;
    }
    set({
      phase: "active",
      questions: missed,
      current: 0,
      answers: missed.map(() => null),
      revealed: false,
      savedOk: false,
    });
  },

  restart: () => {
    set({
      phase: "loading",
      questions: [],
      demo: false,
      current: 0,
      answers: [],
      revealed: false,
      error: null,
      savedOk: false,
    });
    void get().start();
  },

  reset: () =>
    set({
      phase: "setup",
      questions: [],
      demo: false,
      current: 0,
      answers: [],
      revealed: false,
      error: null,
      savedOk: false,
    }),
}));
