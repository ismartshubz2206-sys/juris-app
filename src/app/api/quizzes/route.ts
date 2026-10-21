import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const results = await db.quizResult.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "Couldn't load quiz history." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { subject, topic, total, correct } = (body ?? {}) as {
    subject?: string | null;
    topic?: string | null;
    total?: number;
    correct?: number;
  };

  const validTotal = Number.isFinite(total) ? Math.round(Number(total)) : NaN;
  const validCorrect = Number.isFinite(correct) ? Math.round(Number(correct)) : NaN;

  if (
    !Number.isInteger(validTotal) ||
    validTotal < 1 ||
    validTotal > 50 ||
    !Number.isInteger(validCorrect) ||
    validCorrect < 0 ||
    validCorrect > validTotal
  ) {
    return NextResponse.json({ error: "Invalid quiz result." }, { status: 400 });
  }

  try {
    const result = await db.quizResult.create({
      data: {
        subject: subject ?? null,
        topic: (topic ?? "").toString().slice(0, 200) || null,
        total: validTotal,
        correct: validCorrect,
      },
    });
    return NextResponse.json({ result });
  } catch {
    return NextResponse.json({ error: "Couldn't save the quiz result." }, { status: 500 });
  }
}
