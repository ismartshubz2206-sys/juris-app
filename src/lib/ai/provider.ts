/**
 * JURIS AI provider layer — Google Gemini.
 *
 * Google Gemini is JURIS's only AI provider. All calls are made on the
 * server with the official Google Gen AI SDK (@google/genai). Credentials
 * are read from server-side environment variables only and are never sent
 * to the client, logged, or embedded in the Android APK:
 *
 *   GEMINI_API_KEY  — required. Create at https://aistudio.google.com/apikey
 *   GEMINI_MODEL    — optional. Defaults to DEFAULT_MODEL.
 *
 * SECURITY: the API key belongs to the application owner and is configured
 * in the hosting provider's server-side environment settings — never in the
 * app client, never in NEXT_PUBLIC_* variables.
 */

import { GoogleGenAI } from "@google/genai";

export type ProviderMessage = { role: "user" | "assistant"; content: string };

export interface AIProviderInfo {
  provider: "gemini" | "none";
  model: string;
  configured: boolean;
  hint?: string;
}

export class ProviderError extends Error {
  code: "timeout" | "rate-limited" | "network" | "empty" | "auth" | "server" | "not-configured";
  /** HTTP status when the provider returned one (used to decide retries). */
  status?: number;
  constructor(code: ProviderError["code"], message: string, status?: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/**
 * A currently available, fast Flash-Lite model with a free tier in Google AI
 * Studio (subject to the owner's quota and the model's current terms).
 *
 * Note (measured Oct 2026): gemini-3.6-flash's free tier is capped at ~20
 * generate-content requests/day, which is too tight for daily tutoring.
 * gemini-3.5-flash-lite is the pragmatic default; override with GEMINI_MODEL
 * (e.g. back to gemini-3.6-flash once billing is enabled).
 */
export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

const DEFAULT_TIMEOUT_MS = 90_000;
const TEMPERATURE = 0.6;

function envStr(key: string): string | undefined {
  const v = process.env[key];
  return v && v.trim() !== "" ? v.trim() : undefined;
}

/**
 * Request timeout for Gemini calls. Defaults to 90 s for self-hosting; hosts
 * with shorter function caps (e.g. Vercel Hobby = 60 s) can set
 * GEMINI_TIMEOUT_MS=45000 in their environment.
 */
function requestTimeoutMs(): number {
  const v = Number(envStr("GEMINI_TIMEOUT_MS"));
  return Number.isFinite(v) && v >= 1_000 ? v : DEFAULT_TIMEOUT_MS;
}

/** Whether Gemini is configured, purely from server-side environment. */
export function selectedProvider(): AIProviderInfo {
  const apiKey = envStr("GEMINI_API_KEY");
  if (!apiKey) {
    return {
      provider: "none",
      model: envStr("GEMINI_MODEL") ?? DEFAULT_MODEL,
      configured: false,
      hint:
        "GEMINI_API_KEY is not set on the server. The application owner must add it to the server's environment settings (never inside the app) and restart.",
    };
  }
  return { provider: "gemini", model: envStr("GEMINI_MODEL") ?? DEFAULT_MODEL, configured: true };
}

/* -------------------------------------------------------------------------- */
/* Client (created lazily; the constructor makes no network call)            */
/* -------------------------------------------------------------------------- */

let client: GoogleGenAI | null = null;

/**
 * Test seam: allows unit tests to substitute the client factory without
 * touching the network. Not used anywhere in production code paths.
 */
export const __internals: { createClient: (apiKey: string) => GoogleGenAI } = {
  createClient: (apiKey: string) => new GoogleGenAI({ apiKey }),
};

function getClient(): GoogleGenAI {
  const apiKey = envStr("GEMINI_API_KEY");
  if (!apiKey) {
    throw new ProviderError("not-configured", "Gemini is not configured on the server.");
  }
  if (!client) client = __internals.createClient(apiKey);
  return client;
}

/* -------------------------------------------------------------------------- */
/* Transient service state (honestly surfaced by /api/ai-status)             */
/* -------------------------------------------------------------------------- */

export type TransientStateCode = "rate-limited" | "timeout" | "server";

let transient: { code: TransientStateCode; at: number } | null = null;
const TRANSIENT_TTL_MS = 2 * 60_000;

export function noteTransientState(code: ProviderError["code"]): void {
  if (code === "rate-limited" || code === "timeout" || code === "server") {
    transient = { code, at: Date.now() };
  }
}

export function transientState(): TransientStateCode | null {
  if (transient && Date.now() - transient.at < TRANSIENT_TTL_MS) return transient.code;
  transient = null;
  return null;
}

/* -------------------------------------------------------------------------- */
/* Error mapping                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Map SDK/network failures onto JURIS's stable error codes. The Gen AI SDK
 * throws ApiError objects carrying an HTTP `status`; other throwables with a
 * numeric `status` are handled identically (duck-typed, so tests stay hermetic).
 */
function mapError(err: unknown): ProviderError {
  if (err instanceof ProviderError) return err;

  const status = (err as { status?: unknown } | null | undefined)?.status;
  if (typeof status === "number") {
    if (status === 401 || status === 403) {
      return new ProviderError("auth", "Gemini rejected the server's API key. Check GEMINI_API_KEY on the server.", status);
    }
    if (status === 429) {
      return new ProviderError("rate-limited", "Gemini is rate-limiting requests right now. Wait a moment and try again.", status);
    }
    if (status === 404) {
      return new ProviderError("server", "Gemini does not recognise the configured model. Check GEMINI_MODEL on the server.", status);
    }
    if (status >= 500) {
      return new ProviderError("server", `Gemini had a server error (${status}). Please try again.`, status);
    }
    return new ProviderError("server", `Gemini rejected the request (${status}). Check the configuration.`, status);
  }

  if (err instanceof Error && err.name === "AbortError") {
    return new ProviderError("timeout", "The model took too long to respond.");
  }
  return new ProviderError("network", "Could not reach the AI service.");
}

/* -------------------------------------------------------------------------- */
/* Shared plumbing                                                            */
/* -------------------------------------------------------------------------- */

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new ProviderError("timeout", `${label} request timed out.`)), ms)
    ),
  ]);
}

const RETRYABLE_CODES = new Set(["timeout", "network", "rate-limited", "empty"]);

/**
 * Transient provider failures are retried once. In addition, 5xx provider
 * errors (e.g. 503 UNAVAILABLE) are retried once — Google's API
 * troubleshooting guide explicitly recommends retrying 429/503 with backoff.
 * Permanent client errors (400/401/403/404) are never retried.
 */
function isRetryable(e: ProviderError): boolean {
  return RETRYABLE_CODES.has(e.code) || (e.code === "server" && (e.status ?? 0) >= 500);
}

/**
 * Generate a completion with Gemini.
 *
 * Sends the JURIS system instructions as the system prompt and preserves the
 * conversational history ('assistant' turns are mapped to Gemini's 'model'
 * role). Retries transient failures once with a short backoff.
 */
export async function generateCompletion(
  systemPrompt: string,
  messages: ProviderMessage[],
  opts?: { temperature?: number }
): Promise<string> {
  const info = selectedProvider();
  if (info.provider === "none") {
    throw new ProviderError("not-configured", info.hint ?? "Gemini is not configured on the server.");
  }

  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const run = async (): Promise<string> => {
    const response = await withTimeout(
      getClient().models.generateContent({
        model: info.model,
        contents,
        config: {
          systemInstruction: systemPrompt,
          temperature: opts?.temperature ?? TEMPERATURE,
        },
      }),
      requestTimeoutMs(),
      "Gemini"
    );
    const text: string = response?.text?.trim() ?? "";
    if (!text) throw new ProviderError("empty", "The model returned an empty response.");
    return text;
  };

  try {
    return await run();
  } catch (err) {
    let failure = mapError(err);
    if (isRetryable(failure)) {
      // Google's API guide recommends exponential backoff for 429/503. A
      // timeout already consumed a long wait, so it gets only one extra
      // attempt; other transient failures get two (1.5 s, then 4 s).
      const attempts = failure.code === "timeout" ? 2 : 3;
      for (let i = 1; i < attempts; i++) {
        await new Promise((r) => setTimeout(r, i === 1 ? 1500 : 4000));
        try {
          return await run();
        } catch (err2) {
          failure = mapError(err2);
        }
      }
    }
    noteTransientState(failure.code);
    throw failure;
  }
}

/**
 * Configuration probe used by /api/ai-status. Reports whether Gemini is
 * configured without making a network call (so status checks never consume
 * quota) and never exposes the API key.
 */
export async function probeProvider(): Promise<AIProviderInfo> {
  return selectedProvider();
}
