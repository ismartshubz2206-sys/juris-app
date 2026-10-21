import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateCompletion, ProviderError } from "@/lib/ai/provider";
import { buildTutorSystemPrompt } from "@/lib/ai/prompts";
import { SUBJECT_MAP, TUTOR_MODES, EXAM_MARKS } from "@/lib/subjects";
import { checkRateLimit, clientIpFrom } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60; // Vercel Hobby caps functions at 60 s

const MAX_MESSAGE_CHARS = 4000;
const HISTORY_LIMIT = 20;
const VALID_MODES = new Set(TUTOR_MODES.map((m) => m.id as string));

/** Gemini quota protection: per-IP sliding windows (tunable via env). */
const RATE_LIMITS = { perMinute: 10, perDay: 150 };

function titleFrom(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= 48) return clean || "New conversation";
  return clean.slice(0, 45).trimEnd() + "…";
}

function providerErrorResponse(err: ProviderError): NextResponse {
  const status =
    err.code === "rate-limited"
      ? 429
      : err.code === "timeout"
        ? 504
        : err.code === "auth" || err.code === "not-configured"
          ? 503
          : 502;
  return NextResponse.json(
    {
      error: err.message,
      code: err.code,
    },
    { status }
  );
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`chat:${clientIpFrom(req)}`, RATE_LIMITS);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "The tutor is receiving too many requests at once — please wait a moment.",
        code: "rate-limited",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { message, conversationId, mode, subject, marks } = (body ?? {}) as {
    message?: string;
    conversationId?: string;
    mode?: string;
    subject?: string | null;
    marks?: number | null;
  };

  // ---- Validation -------------------------------------------------------
  if (typeof message !== "string" || message.trim().length === 0) {
    return NextResponse.json({ error: "Please write a message first." }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return NextResponse.json(
      { error: "That message is a little too long — try splitting it into parts." },
      { status: 400 }
    );
  }

  const initMode = VALID_MODES.has(mode ?? "") ? (mode as string) : "chat";
  const initSubject = subject && subject !== "general" && SUBJECT_MAP[subject] ? subject : null;
  const initMarks =
    initMode === "exam" && EXAM_MARKS.includes((marks ?? 0) as (typeof EXAM_MARKS)[number])
      ? (marks as number)
      : null;

  // ---- Find or create the conversation ----------------------------------
  let conversation;
  try {
    if (conversationId) {
      conversation = await db.conversation.findUnique({
        where: { id: conversationId },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
      if (!conversation) {
        return NextResponse.json(
          { error: "That conversation no longer exists. Start a new one." },
          { status: 404 }
        );
      }
    } else {
      conversation = await db.conversation.create({
        data: {
          title: titleFrom(message),
          mode: initMode,
          subject: initSubject,
          marks: initMarks,
          messages: {
            create: { role: "user", content: message.trim() },
          },
        },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Couldn't save the conversation. Please try again." },
      { status: 500 }
    );
  }

  // If re-using a conversation, append the new user message.
  if (conversationId) {
    try {
      const saved = await db.message.create({
        data: { conversationId: conversation.id, role: "user", content: message.trim() },
      });
      conversation.messages.push(saved);
    } catch {
      return NextResponse.json(
        { error: "Couldn't save your message. Please try again." },
        { status: 500 }
      );
    }
  }

  const history = conversation.messages
    .slice(-HISTORY_LIMIT)
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  const systemPrompt = buildTutorSystemPrompt({
    mode: conversation.mode,
    subject: conversation.subject,
    marks: conversation.marks,
  });

  // ---- Generate the tutor's reply ---------------------------------------
  let reply: string;

  try {
    reply = await generateCompletion(systemPrompt, history);
  } catch (err) {
    // Honest error reporting — never a fake AI response.
    if (err instanceof ProviderError) {
      return providerErrorResponse(err);
    }
    return NextResponse.json(
      { error: "The tutor couldn't respond. Please try again.", code: "unknown" },
      { status: 502 }
    );
  }

  // ---- Persist the reply -------------------------------------------------
  let assistantMessage;
  try {
    assistantMessage = await db.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: reply,
        isDemo: false,
      },
    });
    await db.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });
  } catch {
    return NextResponse.json(
      { error: "The tutor replied, but saving it failed. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    conversationId: conversation.id,
    title: conversation.title,
    mode: conversation.mode,
    subject: conversation.subject,
    marks: conversation.marks,
    isDemo: false,
    reply: {
      id: assistantMessage.id,
      role: "assistant",
      content: assistantMessage.content,
      isDemo: false,
      createdAt: assistantMessage.createdAt,
    },
  });
}
