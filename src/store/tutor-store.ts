"use client";

/**
 * Tutor conversation state — persists per exchange to the server.
 */

import { create } from "zustand";
import { api, friendlyError } from "@/lib/api";
import { TUTOR_MODES } from "@/lib/subjects";

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  isDemo?: boolean;
  createdAt?: string;
  /** transient: typewriter reveal for freshly-arrived assistant messages */
  animate?: boolean;
  /** transient: failed user send kept for retry */
  failed?: boolean;
}

interface ChatResponse {
  conversationId: string;
  title: string;
  mode: string;
  subject: string | null;
  marks: number | null;
  isDemo: boolean;
  reply: TutorMessage;
}

interface TutorState {
  loaded: boolean;
  conversationId: string | null;
  title: string;
  mode: string;
  subject: string | null;
  marks: number | null;
  messages: TutorMessage[];
  sending: boolean;
  error: string | null;
  /** text of the last failed user message, for retry */
  lastFailed: string | null;
  /** marks picker visibility (exam mode) */
  historyVersion: number;

  startNew: (opts?: { mode?: string; subject?: string | null; marks?: number | null }) => void;
  setMode: (mode: string) => void;
  setSubject: (subject: string | null) => void;
  setMarks: (marks: number | null) => void;
  send: (text: string) => Promise<void>;
  retry: () => Promise<void>;
  loadConversation: (id: string) => Promise<void>;
  applyPreset: (preset: { mode?: string; subject?: string | null; marks?: number | null }) => void;
  bumpHistory: () => void;
  conversationLocked: () => boolean;
}

const DEFAULTS = {
  loaded: false,
  conversationId: null as string | null,
  title: "New conversation",
  mode: "chat",
  subject: null as string | null,
  marks: null as number | null,
};

export const useTutorStore = create<TutorState>((set, get) => ({
  ...DEFAULTS,
  messages: [],
  sending: false,
  error: null,
  lastFailed: null,
  historyVersion: 0,

  startNew: (opts) => {
    const { sending } = get();
    if (sending) return;
    set({
      ...DEFAULTS,
      loaded: true,
      mode: opts?.mode ?? "chat",
      subject: opts?.subject ?? null,
      marks: opts?.marks ?? null,
      messages: [],
      error: null,
      lastFailed: null,
    });
  },

  applyPreset: (preset) => {
    const { sending } = get();
    if (sending) return;
    set({
      ...DEFAULTS,
      loaded: true,
      mode: preset.mode ?? "chat",
      subject: preset.subject ?? null,
      marks: preset.marks ?? null,
      messages: [],
      error: null,
      lastFailed: null,
    });
  },

  setMode: (mode) => {
    const { sending, conversationId } = get();
    if (sending) return;
    // Mode/subject define the conversation's system instruction, so they are
    // fixed once the conversation has begun. Changing them starts afresh.
    if (conversationId) {
      set({
        ...DEFAULTS,
        loaded: true,
        mode,
        messages: [],
        error: null,
        lastFailed: null,
      });
    } else {
      set({ mode });
    }
  },

  setSubject: (subject) => {
    const { sending, conversationId } = get();
    if (sending) return;
    if (conversationId) {
      set({
        ...DEFAULTS,
        loaded: true,
        subject,
        messages: [],
        error: null,
        lastFailed: null,
      });
    } else {
      set({ subject });
    }
  },

  setMarks: (marks) => {
    const { sending } = get();
    if (sending) return;
    set({ marks });
  },

  conversationLocked: () => get().conversationId !== null,

  send: async (text) => {
    const trimmed = text.trim();
    if (!trimmed || get().sending) return;

    const optimistic: TutorMessage = {
      id: `local-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    set((s) => ({
      sending: true,
      error: null,
      lastFailed: null,
      messages: [...s.messages.map((m) => ({ ...m, animate: false })), optimistic],
    }));

    try {
      const res = await api<ChatResponse>("/api/chat", {
        method: "POST",
        timeoutMs: 120_000,
        body: {
          conversationId: get().conversationId,
          mode: get().mode,
          subject: get().subject,
          marks: get().mode === "exam" ? get().marks : null,
          message: trimmed,
        },
      });

      set((s) => ({
        conversationId: res.conversationId,
        title: res.title,
        mode: res.mode,
        subject: res.subject,
        marks: res.marks,
        sending: false,
        messages: [
          ...s.messages.filter((m) => m.id !== optimistic.id),
          { ...optimistic, id: `u-${res.reply.id}` },
          { ...res.reply, animate: true },
        ],
        historyVersion: s.historyVersion + 1,
      }));
    } catch (err) {
      set((s) => ({
        sending: false,
        error: friendlyError(err),
        lastFailed: trimmed,
        messages: s.messages.map((m) =>
          m.id === optimistic.id ? { ...m, failed: true } : m
        ),
      }));
    }
  },

  retry: async () => {
    const { lastFailed } = get();
    if (!lastFailed) return;
    // Remove the failed bubble, then resend.
    set((s) => ({
      messages: s.messages.filter((m) => m.content !== lastFailed || !m.failed),
      error: null,
      lastFailed: null,
    }));
    await get().send(lastFailed);
  },

  loadConversation: async (id) => {
    set({ sending: true });
    try {
      const data = await api<{
        conversation: {
          id: string;
          title: string;
          mode: string;
          subject: string | null;
          marks: number | null;
          messages: TutorMessage[];
        };
      }>(`/api/conversations/${id}`);
      const c = data.conversation;
      set({
        loaded: true,
        conversationId: c.id,
        title: c.title,
        mode: TUTOR_MODES.some((m) => m.id === c.mode) ? c.mode : "chat",
        subject: c.subject,
        marks: c.marks,
        messages: c.messages.map((m) => ({ ...m, animate: false })),
        sending: false,
        error: null,
        lastFailed: null,
      });
    } catch (err) {
      set({ sending: false, error: friendlyError(err) });
    }
  },

  bumpHistory: () => set((s) => ({ historyVersion: s.historyVersion + 1 })),
}));
