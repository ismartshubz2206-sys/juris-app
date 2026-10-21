/**
 * Client-side API helper with timeouts and structured errors.
 */

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status: number, code = "error") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  timeoutMs?: number;
}

export async function api<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { method = "GET", body, timeoutMs = 30_000 } = opts;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      /* non-JSON body */
    }

    if (!res.ok) {
      const msg =
        (data as { error?: string; message?: string } | null)?.error ??
        (data as { message?: string } | null)?.message ??
        `Request failed (${res.status})`;
      const code = (data as { code?: string } | null)?.code ?? `http-${res.status}`;
      throw new ApiError(msg, res.status, code);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("That took too long — please try again.", 408, "timeout");
    }
    throw new ApiError(
      "Couldn't reach JURIS. Check your connection and try again.",
      0,
      "network"
    );
  } finally {
    clearTimeout(timer);
  }
}

/** Friendly, human error messages mapped from error codes. */
export function friendlyError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "timeout") return "The tutor is thinking very hard — the request timed out. Try again, or ask a shorter question.";
    if (err.code === "rate-limited") return "The AI service is busy or its quota is paused right now. Take a short breath and try again.";
    if (err.code === "not-configured") return "The AI tutor isn't connected on the server yet. Nothing is needed from you — please try again a little later.";
    if (err.code === "auth") return "The AI service rejected the server's connection. The app's owner has been notified in the server logs — nothing is needed from you.";
    return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}
