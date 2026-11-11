/**
 * Standardized, security-hardened translation error handling.
 * Prevents information disclosure (OWASP CWE-209) by masking raw upstream
 * endpoint URLs, API keys, and stack traces while providing clear,
 * actionable guidance to the user.
 */

export type TranslationErrorCode =
  | "AUTH_REQUIRED"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "INVALID_REQUEST"
  | "NETWORK_ERROR"
  | "TRANSLATION_FAILED";

export class TranslationError extends Error {
  public readonly code: TranslationErrorCode;
  public readonly statusCode: number;

  constructor(code: TranslationErrorCode, userFriendlyMessage: string, statusCode = 500) {
    super(userFriendlyMessage);
    this.name = "TranslationError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Sanitizes any raw server error before returning it in an API response.
 * Completely strips URLs, internal stack traces, API keys, and vendor error objects.
 */
export function sanitizeTranslationError(error: unknown): {
  code: TranslationErrorCode;
  message: string;
  statusCode: number;
} {
  if (error instanceof TranslationError) {
    return {
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  const rawMsg = error instanceof Error ? error.message.toLowerCase() : "";

  // Authentication & API key issues
  if (
    rawMsg.includes("api key") ||
    rawMsg.includes("auth") ||
    rawMsg.includes("unauthorized") ||
    rawMsg.includes("401") ||
    rawMsg.includes("403")
  ) {
    return {
      code: "AUTH_REQUIRED",
      message: "Authentication failed. Please verify your API key in Settings.",
      statusCode: 401,
    };
  }

  // Rate limits & quotas
  if (
    rawMsg.includes("rate") ||
    rawMsg.includes("quota") ||
    rawMsg.includes("429") ||
    rawMsg.includes("456") ||
    rawMsg.includes("exhausted")
  ) {
    return {
      code: "RATE_LIMITED",
      message: "Translation service limit reached. Please wait a moment or try another provider.",
      statusCode: 429,
    };
  }

  // Network timeouts & service unreachable
  if (
    rawMsg.includes("abort") ||
    rawMsg.includes("timeout") ||
    rawMsg.includes("network") ||
    rawMsg.includes("econnrefused") ||
    rawMsg.includes("502") ||
    rawMsg.includes("503") ||
    rawMsg.includes("504")
  ) {
    return {
      code: "SERVICE_UNAVAILABLE",
      message: "The translation service is temporarily unavailable. Please try again shortly.",
      statusCode: 503,
    };
  }

  // Invalid payload or language pairs
  if (rawMsg.includes("bad request") || rawMsg.includes("invalid") || rawMsg.includes("400")) {
    return {
      code: "INVALID_REQUEST",
      message: "Unable to process subtitle batch. Please verify language selection.",
      statusCode: 400,
    };
  }

  // Generic fallback: never expose raw message or system details
  return {
    code: "TRANSLATION_FAILED",
    message: "Translation service encountered an error. Please try again or switch providers in Settings.",
    statusCode: 500,
  };
}

/**
 * Client-side error message resolver. Ensures that no technical details,
 * HTTP status codes, or raw endpoint errors are displayed to the user.
 */
export function getClientFriendlyErrorMessage(
  status: number,
  code?: string,
  serverMessage?: string
): string {
  if (code === "AUTH_REQUIRED" || status === 401 || status === 403) {
    return "Authentication failed. Please check your translation API key in Settings.";
  }

  if (code === "RATE_LIMITED" || status === 429) {
    return "Translation rate limit reached. Please wait a moment or switch engines.";
  }

  if (code === "SERVICE_UNAVAILABLE" || status === 502 || status === 503 || status === 504) {
    return "The translation service is currently unreachable. Please try again in a few moments.";
  }

  if (code === "INVALID_REQUEST" || status === 400) {
    return "Unable to process subtitle cues. Please verify your language settings.";
  }

  // Only use server message if it is clean and does not leak technical internals
  if (
    serverMessage &&
    typeof serverMessage === "string" &&
    !serverMessage.includes("http") &&
    !serverMessage.includes("{") &&
    !serverMessage.includes("Error:") &&
    !serverMessage.includes("status") &&
    !serverMessage.includes("API")
  ) {
    return serverMessage;
  }

  return "Translation service encountered an issue. Please try again or switch providers in Settings.";
}

