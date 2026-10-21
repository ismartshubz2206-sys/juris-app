import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

/**
 * Onboarding flag only. The personal welcome message is a fixed,
 * source-controlled constant (src/lib/constants.ts) and is intentionally not
 * stored here or editable from the app.
 */
export async function GET() {
  try {
    const rows = await db.appSetting.findMany();
    const settings: Record<string, string> = {};
    for (const row of rows) settings[row.key] = row.value;
    return NextResponse.json({
      settings: {
        onboarded: settings.onboarded ?? "0",
      },
    });
  } catch {
    return NextResponse.json({
      settings: { onboarded: "0" },
    });
  }
}

export async function PUT(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { onboarded } = (body ?? {}) as {
    onboarded?: string;
  };

  const updates: { key: string; value: string }[] = [];

  if (onboarded !== undefined) {
    updates.push({ key: "onboarded", value: onboarded === "1" ? "1" : "0" });
  }

  if (updates.length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  try {
    for (const u of updates) {
      await db.appSetting.upsert({
        where: { key: u.key },
        update: { value: u.value },
        create: { key: u.key, value: u.value },
      });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't save settings." }, { status: 500 });
  }
}
