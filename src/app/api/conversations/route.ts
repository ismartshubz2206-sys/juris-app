import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const conversations = await db.conversation.findMany({
      orderBy: { updatedAt: "desc" },
      take: 60,
      select: {
        id: true,
        title: true,
        mode: true,
        subject: true,
        marks: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    });
    return NextResponse.json({
      conversations: conversations.map((c) => ({
        id: c.id,
        title: c.title,
        mode: c.mode,
        subject: c.subject,
        marks: c.marks,
        updatedAt: c.updatedAt,
        messageCount: c._count.messages,
      })),
    });
  } catch {
    return NextResponse.json({ error: "Couldn't load conversations." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const all = req.nextUrl.searchParams.get("all");

  try {
    if (all === "1") {
      await db.conversation.deleteMany({});
      return NextResponse.json({ ok: true });
    }
    if (!id) {
      return NextResponse.json({ error: "Missing conversation id." }, { status: 400 });
    }
    const existing = await db.conversation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }
    await db.conversation.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't delete the conversation." }, { status: 500 });
  }
}
