import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const notes = await db.note.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ notes });
  } catch {
    return NextResponse.json({ error: "Couldn't load notes." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { title, content, kind } = (body ?? {}) as {
    title?: string;
    content?: string;
    kind?: string;
  };

  if (typeof title !== "string" || title.trim().length < 1 || title.trim().length > 120) {
    return NextResponse.json(
      { error: "Give the note a title (up to 120 characters)." },
      { status: 400 }
    );
  }
  if (typeof content !== "string" || content.trim().length < 1 || content.length > 30000) {
    return NextResponse.json(
      { error: "The note content looks empty or too long." },
      { status: 400 }
    );
  }

  const validKind = kind === "personal" ? "personal" : "saved";

  try {
    const note = await db.note.create({
      data: { title: title.trim(), content: content.trim(), kind: validKind },
    });
    return NextResponse.json({ note });
  } catch {
    return NextResponse.json({ error: "Couldn't save the note." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing note id." }, { status: 400 });
  }
  try {
    await db.note.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't delete the note." }, { status: 500 });
  }
}
