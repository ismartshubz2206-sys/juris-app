"use client";

/**
 * Conversation history — a left sheet listing past conversations.
 */

import { useCallback, useEffect, useState } from "react";
import { History, Plus, Trash2, MessageCircle } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useTutorStore } from "@/store/tutor-store";
import { useAppStore } from "@/store/app-store";
import { api } from "@/lib/api";
import { TUTOR_MODES, SUBJECT_MAP } from "@/lib/subjects";

interface ConversationRow {
  id: string;
  title: string;
  mode: string;
  subject: string | null;
  updatedAt: string;
  messageCount: number;
}

export function HistorySheet() {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const historyVersion = useTutorStore((s) => s.historyVersion);
  const conversationId = useTutorStore((s) => s.conversationId);
  const loadConversation = useTutorStore((s) => s.loadConversation);
  const startNew = useTutorStore((s) => s.startNew);
  const navigate = useAppStore((s) => s.navigate);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ conversations: ConversationRow[] }>("/api/conversations");
      setRows(data.conversations);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void refresh();
  }, [open, historyVersion, refresh]);

  const remove = async (id: string) => {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    setConfirmId(null);
    try {
      await api(`/api/conversations?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      setRows((r) => r.filter((x) => x.id !== id));
      if (useTutorStore.getState().conversationId === id) {
        startNew();
      }
    } catch {
      /* ignore */
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Conversation history"
          className="h-10 w-10 rounded-full text-juris-mist hover:text-juris-lavender"
        >
          <History className="h-[18px] w-[18px]" aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px] border-r border-white/10 bg-[#0b0817]/95 p-0 backdrop-blur-2xl">
        <SheetHeader className="border-b border-white/[0.07] px-4 py-4">
          <SheetTitle className="text-[15px] font-semibold text-foreground">
            Conversations
          </SheetTitle>
          <Button
            onClick={() => {
              startNew();
              setOpen(false);
            }}
            size="sm"
            className="glow-violet mt-2 w-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
          >
            <Plus className="mr-1.5 h-4 w-4" aria-hidden />
            New conversation
          </Button>
        </SheetHeader>
        <div className="scroll-thin h-[calc(100vh-130px)] overflow-y-auto p-3 pb-safe">
          {loading && rows.length === 0 && (
            <div className="space-y-2 px-1 pt-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="shimmer-line h-14 rounded-xl" />
              ))}
            </div>
          )}
          {!loading && rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <MessageCircle className="h-6 w-6 text-juris-mist" aria-hidden />
              <p className="text-[13px] text-juris-mist">
                No conversations yet. Your history will appear here.
              </p>
            </div>
          )}
          <div className="space-y-1.5">
            {rows.map((c) => {
              const modeName = TUTOR_MODES.find((m) => m.id === c.mode)?.name ?? "Discussion";
              return (
                <div
                  key={c.id}
                  className={`group flex items-center gap-1 rounded-xl px-2 py-2 transition-colors ${
                    c.id === conversationId ? "bg-accent" : "hover:bg-white/[0.04]"
                  }`}
                >
                  <button
                    onClick={() => {
                      void loadConversation(c.id);
                      navigate("tutor");
                      setOpen(false);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p
                      className={`truncate text-[13px] font-medium ${
                        c.id === conversationId ? "text-juris-lavender" : "text-[#d9d3ec]"
                      }`}
                    >
                      {c.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-juris-mist">
                      {modeName}
                      {c.subject && c.subject !== "general"
                        ? ` · ${SUBJECT_MAP[c.subject]?.short ?? c.subject}`
                        : ""}{" "}
                      · {new Date(c.updatedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </button>
                  <button
                    onClick={() => void remove(c.id)}
                    aria-label={`Delete conversation: ${c.title}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-juris-mist/50 opacity-0 transition-all hover:text-rose-300 group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
          {confirmId && (
            <p className="px-2 pt-3 text-center text-[11px] text-juris-mist">
              Tap the bin again to confirm deletion.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
