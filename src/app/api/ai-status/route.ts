import { NextResponse } from "next/server";
import { probeProvider, transientState } from "@/lib/ai/provider";

export const runtime = "nodejs";

let cached: { at: number; info: Awaited<ReturnType<typeof probeProvider>>; state: string | null } | null = null;
const CACHE_MS = 30_000;

export async function GET() {
  const state = transientState();
  if (cached && Date.now() - cached.at < CACHE_MS && cached.state === state) {
    return NextResponse.json({ ...cached.info, state });
  }
  try {
    const info = await probeProvider();
    cached = { at: Date.now(), info, state };
    return NextResponse.json({ ...info, state });
  } catch {
    return NextResponse.json({
      provider: "none",
      model: "",
      configured: false,
      hint: "Could not probe the AI provider.",
      state: null,
    });
  }
}
