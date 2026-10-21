import { NextRequest, NextResponse } from "next/server";
import { generateCompletion, ProviderError } from "@/lib/ai/provider";
import { buildQuizPrompt } from "@/lib/ai/prompts";
import { SUBJECT_MAP } from "@/lib/subjects";
import { checkRateLimit, clientIpFrom } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60; // Vercel Hobby caps functions at 60 s

/** Gemini quota protection: per-IP sliding windows (tunable via env). */
const RATE_LIMITS = { perMinute: 6, perDay: 60 };

interface RawQuestion {
  question?: unknown;
  options?: unknown;
  answerIndex?: unknown;
  explanation?: unknown;
  topic?: unknown;
}

function sanitizeQuestions(raw: unknown): {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  topic: string;
}[] {
  const arr = Array.isArray(raw) ? raw : [];
  const out: {
    question: string;
    options: string[];
    answerIndex: number;
    explanation: string;
    topic: string;
  }[] = [];

  for (const item of arr as RawQuestion[]) {
    const question = typeof item?.question === "string" ? item.question.trim() : "";
    const options = Array.isArray(item?.options)
      ? (item.options as unknown[]).map((o) => String(o ?? "").trim()).filter(Boolean)
      : [];
    const answerIndex = typeof item?.answerIndex === "number" ? item.answerIndex : -1;
    const explanation = typeof item?.explanation === "string" ? item.explanation.trim() : "";
    const topic = typeof item?.topic === "string" ? item.topic.trim() : "";

    if (
      question.length >= 8 &&
      options.length === 4 &&
      answerIndex >= 0 &&
      answerIndex <= 3 &&
      explanation.length >= 10
    ) {
      out.push({
        question,
        options: options.slice(0, 4),
        answerIndex,
        explanation,
        topic: topic || "General",
      });
    }
  }
  return out;
}

/** Tolerant JSON extraction — models sometimes wrap JSON in prose or fences. */
function extractJsonArray(text: string): unknown {
  let t = text.trim();
  t = t.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");

  const start = t.indexOf("[");
  const end = t.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) throw new Error("No JSON array found");
  const slice = t.slice(start, end + 1);
  return JSON.parse(slice);
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`quiz:${clientIpFrom(req)}`, RATE_LIMITS);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "The quiz service is receiving too many requests at once — please wait a moment.",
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

  const { subject, topic, count, difficulty } = (body ?? {}) as {
    subject?: string;
    topic?: string;
    count?: number;
    difficulty?: string;
  };

  const validSubject = subject && SUBJECT_MAP[subject] ? subject : "general";
  const validTopic = typeof topic === "string" ? topic.trim().slice(0, 200) : "";
  const validCount = Math.min(10, Math.max(3, Number.isFinite(count) ? Number(count) : 5));
  const validDifficulty = ["gentle", "moderate", "challenging"].includes(difficulty ?? "")
    ? difficulty
    : "moderate";

  const prompt = buildQuizPrompt({
    subject: validSubject,
    topic: validTopic,
    count: validCount,
    difficulty: validDifficulty ?? "moderate",
  });

  let questions: ReturnType<typeof sanitizeQuestions> = [];

  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string;
    try {
      text = await generateCompletion(
        "You are JURIS, a careful and accurate quiz creator for a law student. You always follow the requested output format exactly.",
        [{ role: "user", content: prompt }]
      );
    } catch (err) {
      // Honest error reporting — never a fake AI response.
      if (err instanceof ProviderError) {
        const status =
          err.code === "rate-limited"
            ? 429
            : err.code === "timeout"
              ? 504
              : err.code === "auth" || err.code === "not-configured"
                ? 503
                : 502;
        return NextResponse.json({ error: err.message, code: err.code }, { status });
      }
      return NextResponse.json(
        { error: "Couldn't generate the quiz. Please try again.", code: "unknown" },
        { status: 502 }
      );
    }

    try {
      questions = sanitizeQuestions(extractJsonArray(text));
    } catch {
      questions = [];
    }

    if (questions.length >= 3) break;
  }

  if (questions.length < 3) {
    return NextResponse.json(
      {
        error:
          "The tutor couldn't compose a clean quiz just now. Please try again — or narrow the topic.",
        code: "parse",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ questions: questions.slice(0, validCount), demo: false });
}
