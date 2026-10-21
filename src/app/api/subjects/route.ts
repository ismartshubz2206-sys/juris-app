import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { SUBJECTS } from "@/lib/subjects";

export const runtime = "nodejs";

export async function GET() {
  try {
    const rows = await db.subjectSelection.findMany({
      orderBy: { selectedAt: "asc" },
      select: { subject: true },
    });
    const selected = rows.map((r) => r.subject);
    return NextResponse.json({ selected });
  } catch {
    return NextResponse.json({ selected: [] });
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { subject } = (body ?? {}) as { subject?: string };
  if (!subject || !SUBJECTS.some((s) => s.id === subject)) {
    return NextResponse.json({ error: "Unknown subject." }, { status: 400 });
  }

  try {
    const existing = await db.subjectSelection.findUnique({ where: { subject } });
    if (existing) {
      await db.subjectSelection.delete({ where: { subject } });
    } else {
      await db.subjectSelection.create({ data: { subject } });
    }
    const rows = await db.subjectSelection.findMany({
      orderBy: { selectedAt: "asc" },
      select: { subject: true },
    });
    return NextResponse.json({ selected: rows.map((r) => r.subject) });
  } catch {
    return NextResponse.json({ error: "Couldn't update subjects." }, { status: 500 });
  }
}
