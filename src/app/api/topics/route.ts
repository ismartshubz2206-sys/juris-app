import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { SUBJECTS } from "@/lib/subjects";

export const runtime = "nodejs";

const VALID_STATUSES = new Set(["learning", "understood", "revision"]);

export async function GET() {
  try {
    const topics = await db.topicProgress.findMany({
      orderBy: [{ subject: "asc" }, { updatedAt: "desc" }],
    });
    return NextResponse.json({ topics });
  } catch {
    return NextResponse.json({ error: "Couldn't load topics." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { subject, title } = (body ?? {}) as { subject?: string; title?: string };
  if (!subject || !SUBJECTS.some((s) => s.id === subject)) {
    return NextResponse.json({ error: "Choose a valid subject." }, { status: 400 });
  }
  if (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 120) {
    return NextResponse.json(
      { error: "Topic name should be between 2 and 120 characters." },
      { status: 400 }
    );
  }

  try {
    const topic = await db.topicProgress.upsert({
      where: { subject_title: { subject, title: title.trim() } },
      update: {},
      create: { subject, title: title.trim(), status: "learning" },
    });
    return NextResponse.json({ topic });
  } catch {
    return NextResponse.json({ error: "Couldn't add the topic." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { id, status } = (body ?? {}) as { id?: string; status?: string };
  if (!id) {
    return NextResponse.json({ error: "Missing topic id." }, { status: 400 });
  }
  if (!status || !VALID_STATUSES.has(status)) {
    return NextResponse.json({ error: "Invalid topic status." }, { status: 400 });
  }

  try {
    const topic = await db.topicProgress.update({ where: { id }, data: { status } });
    return NextResponse.json({ topic });
  } catch {
    return NextResponse.json({ error: "Couldn't update the topic." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing topic id." }, { status: 400 });
  }
  try {
    await db.topicProgress.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't remove the topic." }, { status: 500 });
  }
}
