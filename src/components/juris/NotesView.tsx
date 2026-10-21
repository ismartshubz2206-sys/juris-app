"use client";

/**
 * Saved explanations & personal notes.
 */

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Trash2, Copy, StickyNote, Sparkles, ChevronDown, Plus, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PageHeader, PageWrap, GlassCard, EmptyState, ModeBadge } from "./shared";
import { useAppStore } from "@/store/app-store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface NoteRow {
  id: string;
  title: string;
  content: string;
  kind: string;
  createdAt: string;
}

export function NotesView() {
  const back = useAppStore((s) => s.back);
  const { toast } = useToast();

  const [notes, setNotes] = useState<NoteRow[] | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const d = await api<{ notes: NoteRow[] }>("/api/notes");
      setNotes(d.notes);
    } catch {
      setNotes([]);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const addNote = async () => {
    if (!title.trim() || !content.trim()) {
      toast({ title: "Give your note a title and some words." });
      return;
    }
    setSaving(true);
    try {
      await api("/api/notes", {
        method: "POST",
        body: { title: title.trim(), content: content.trim(), kind: "personal" },
      });
      setTitle("");
      setContent("");
      setDialogOpen(false);
      await load();
      toast({ title: "Note saved ♥", duration: 1800 });
    } catch {
      toast({ title: "Couldn't save the note. Please try again.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setNotes((ns) => (ns ?? []).filter((n) => n.id !== id));
    try {
      await api(`/api/notes?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      void load();
    }
  };

  const copy = async (n: NoteRow) => {
    try {
      await navigator.clipboard.writeText(n.content);
      toast({ title: "Copied", duration: 1500 });
    } catch {
      toast({ title: "Couldn't copy on this device." });
    }
  };

  const saved = notes?.filter((n) => n.kind === "saved") ?? [];
  const personal = notes?.filter((n) => n.kind === "personal") ?? [];

  const renderNote = (n: NoteRow) => {
    const open = expanded === n.id;
    return (
      <GlassCard key={n.id} className="p-4">
        <button
          onClick={() => setExpanded(open ? null : n.id)}
          className="flex w-full items-start gap-3 text-left"
          aria-expanded={open}
        >
          {n.kind === "saved" ? (
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-juris-lavender" aria-hidden />
          ) : (
            <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-juris-lavender" aria-hidden />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-medium text-foreground">{n.title}</p>
            <p className="mt-0.5 text-[11px] text-juris-mist">
              {n.kind === "saved" ? "Saved explanation" : "Your note"} ·{" "}
              {new Date(n.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
              })}
            </p>
          </div>
          <ChevronDown
            className={cn(
              "mt-0.5 h-4 w-4 shrink-0 text-juris-mist transition-transform",
              open && "rotate-180"
            )}
            aria-hidden
          />
        </button>
        {open && (
          <div className="animate-fade-in mt-3 border-t border-white/[0.07] pt-3">
            <div className="scroll-thin max-h-72 overflow-y-auto">
              {n.kind === "saved" ? (
                <div className="md">
                  <ReactMarkdown>{n.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#d3cdea]">
                  {n.content}
                </p>
              )}
            </div>
            <div className="mt-3 flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void copy(n)}
                className="h-8 rounded-full px-3 text-[12px] text-juris-mist hover:text-juris-lavender"
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Copy
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void remove(n.id)}
                className="h-8 rounded-full px-3 text-[12px] text-juris-mist hover:text-rose-300"
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Delete
              </Button>
            </div>
          </div>
        )}
      </GlassCard>
    );
  };

  return (
    <PageWrap>
      <PageHeader
        title="Saved & Notes"
        subtitle="Your personal study shelf"
        onBack={back}
        right={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                size="icon"
                aria-label="Write a new note"
                className="h-10 w-10 rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
              >
                <Plus className="h-5 w-5" aria-hidden />
              </Button>
            </DialogTrigger>
            <DialogContent
              aria-describedby={undefined}
              className="max-w-[440px] border-white/10 bg-[#131022]"
            >
              <DialogHeader>
                <DialogTitle className="text-foreground">Write a note</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 pt-1">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value.slice(0, 120))}
                  placeholder="Title — e.g. Mnemonic for Art. 21 cases"
                  aria-label="Note title"
                  className="h-11 rounded-xl border-white/10 bg-white/[0.04]"
                />
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value.slice(0, 8000))}
                  placeholder="Write anything — doubts, mnemonics, reminders…"
                  aria-label="Note content"
                  className="min-h-[140px] rounded-xl border-white/10 bg-white/[0.04]"
                />
                <Button
                  onClick={() => void addNote()}
                  disabled={saving}
                  className="glow-violet w-full rounded-full bg-gradient-to-r from-[#7c3aed] to-[#8b5cf6] text-white"
                >
                  Save note
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {notes === null ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="shimmer-line h-16 rounded-2xl" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={FileDown}
          title="Nothing saved yet"
          body="Tap the bookmark icon under any tutor reply to save it here. You can also write your own notes with the + button."
        />
      ) : (
        <>
          {saved.length > 0 && (
            <div className="mb-5">
              <div className="mb-2 flex items-center gap-2 px-1">
                <h2 className="text-[12px] font-medium uppercase tracking-[0.18em] text-juris-mist">
                  Saved explanations
                </h2>
                <ModeBadge tone="violet">{saved.length}</ModeBadge>
              </div>
              <div className="space-y-2.5">{saved.map(renderNote)}</div>
            </div>
          )}
          {personal.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-2 px-1">
                <h2 className="text-[12px] font-medium uppercase tracking-[0.18em] text-juris-mist">
                  Personal notes
                </h2>
                <ModeBadge tone="mist">{personal.length}</ModeBadge>
              </div>
              <div className="space-y-2.5">{personal.map(renderNote)}</div>
            </div>
          )}
        </>
      )}
    </PageWrap>
  );
}
