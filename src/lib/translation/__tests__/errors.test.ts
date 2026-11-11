import { describe, it, expect } from "vitest";
import {
  TranslationError,
  sanitizeTranslationError,
  getClientFriendlyErrorMessage,
} from "../errors";

describe("Security-Hardened Translation Error Sanitization", () => {
  it("sanitizes raw upstream provider errors and prevents information disclosure", () => {
    // Simulated raw Gemini error containing model endpoints, internal error codes, and sensitive URLs
    const rawGeminiError = new Error(
      `Gemini API error (400): {"error": {"code": 400, "message": "API key not valid. Please pass a valid API key. [https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=AIzaSyD-XYZ]"}}`
    );

    const sanitized = sanitizeTranslationError(rawGeminiError);

    expect(sanitized.code).toBe("AUTH_REQUIRED");
    expect(sanitized.statusCode).toBe(401);
    expect(sanitized.message).toBe(
      "Authentication failed. Please verify your API key in Settings."
    );
    // Crucial security check: Ensure no URLs, query params, or model names leak
    expect(sanitized.message).not.toContain("googleapis.com");
    expect(sanitized.message).not.toContain("AIzaSy");
    expect(sanitized.message).not.toContain("gemini-2.0-flash");
  });

  it("sanitizes raw rate-limit / quota errors", () => {
    const rawRateError = new Error("OpenAI API error (429): Rate limit reached for requests per minute");
    const sanitized = sanitizeTranslationError(rawRateError);

    expect(sanitized.code).toBe("RATE_LIMITED");
    expect(sanitized.statusCode).toBe(429);
    expect(sanitized.message).toBe(
      "Translation service limit reached. Please wait a moment or try another provider."
    );
    expect(sanitized.message).not.toContain("OpenAI");
  });

  it("sanitizes network timeouts and service interruptions", () => {
    const rawNetworkError = new Error("connect ECONNREFUSED 142.250.190.42:443");
    const sanitized = sanitizeTranslationError(rawNetworkError);

    expect(sanitized.code).toBe("SERVICE_UNAVAILABLE");
    expect(sanitized.statusCode).toBe(503);
    expect(sanitized.message).toBe(
      "The translation service is temporarily unavailable. Please try again shortly."
    );
    expect(sanitized.message).not.toContain("142.250.190.42");
  });

  it("handles unknown or arbitrary server exceptions safely", () => {
    const arbitraryError = new Error("Fatal: null pointer at 0x7ffd19 in libv8_monolith.so");
    const sanitized = sanitizeTranslationError(arbitraryError);

    expect(sanitized.code).toBe("TRANSLATION_FAILED");
    expect(sanitized.statusCode).toBe(500);
    expect(sanitized.message).toBe(
      "Translation service encountered an error. Please try again or switch providers in Settings."
    );
    expect(sanitized.message).not.toContain("0x7ffd19");
  });

  it("preserves intentionally structured TranslationError instances", () => {
    const customError = new TranslationError("AUTH_REQUIRED", "Please configure your key in Settings.", 401);
    const sanitized = sanitizeTranslationError(customError);

    expect(sanitized.code).toBe("AUTH_REQUIRED");
    expect(sanitized.message).toBe("Please configure your key in Settings.");
    expect(sanitized.statusCode).toBe(401);
  });

  it("filters client-side messages and rejects leaked technical details", () => {
    // When a server happens to send a raw technical message
    const unsafeServerMessage = "Error: fetch failed to http://internal-cluster-ip:8080/translate";
    const clientMessage = getClientFriendlyErrorMessage(500, undefined, unsafeServerMessage);

    expect(clientMessage).toBe(
      "Translation service encountered an issue. Please try again or switch providers in Settings."
    );
    expect(clientMessage).not.toContain("internal-cluster-ip");
    expect(clientMessage).not.toContain("fetch failed");

    // Valid friendly message should pass through
    const safeServerMessage = "Authentication failed. Please check your translation API key in Settings.";
    const validClientMessage = getClientFriendlyErrorMessage(401, "AUTH_REQUIRED", safeServerMessage);
    expect(validClientMessage).toBe("Authentication failed. Please check your translation API key in Settings.");
  });
});

