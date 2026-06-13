// Generic, leak-proof error handling for the AI endpoint (Constitution V,
// FR-013). The client only ever sees an opaque message + a coarse code; full
// detail is logged server-side for debugging.

export type AiErrorCode =
  | "bad_input"
  | "rate_limited"
  | "unavailable"
  | "invalid_ai_output"
  | "server_error";

const USER_MESSAGE: Record<AiErrorCode, string> = {
  bad_input: "That request looks off. Please rephrase and try again.",
  rate_limited: "You're going a bit fast. Wait a moment and try again.",
  unavailable: "The assistant is busy right now. Please try again shortly.",
  invalid_ai_output:
    "The assistant couldn't produce a clean result. Your matrix is unchanged — try again.",
  server_error: "Something went wrong. Your matrix is safe. Please try again.",
};

export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    /** Internal detail — logged, never sent to the client. */
    detail?: string
  ) {
    super(detail ?? code);
    this.name = "AiError";
  }
}

export interface ErrorEnvelope {
  status: number;
  body: { ok: false; error: string; code: AiErrorCode };
}

const STATUS: Record<AiErrorCode, number> = {
  bad_input: 400,
  rate_limited: 429,
  unavailable: 503,
  invalid_ai_output: 502,
  server_error: 500,
};

/** Map any thrown value to a safe client envelope, logging the real cause. */
export function safeError(err: unknown): ErrorEnvelope {
  const code: AiErrorCode = err instanceof AiError ? err.code : "server_error";
  // Server-side log only — keeps provider names, stack traces, keys off the wire.
  console.error("[ai] error", {
    code,
    detail: err instanceof Error ? err.message : String(err),
  });
  return {
    status: STATUS[code],
    body: { ok: false, error: USER_MESSAGE[code], code },
  };
}
