import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { translateWithFreeEngine } from "../engine";
import { SubtitleCue } from "@/lib/subtitles/types";

describe("Free Google Translate Engine with Batching & Security Hardening", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("translates a single cue directly without delimiters", async () => {
    const mockCues: SubtitleCue[] = [
      {
        id: 1,
        startTime: "00:00:01,000",
        endTime: "00:00:03,000",
        startSeconds: 1,
        endSeconds: 3,
        originalText: "Hello",
        translatedText: "",
      },
    ];

    // Mock Google Translate response for a single query
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [[["ഹലോ", "Hello", null, null, 10]], null, "en"],
    } as unknown as Response);

    const result = await translateWithFreeEngine(mockCues, "en", "ml");

    expect(result.cues).toHaveLength(1);
    expect(result.cues[0].translatedText).toBe("ഹലോ");
    expect(result.cues[0].status).toBe("completed");
    expect(result.detectedSourceLang).toBe("en");
    expect(global.fetch).toHaveBeenCalledTimes(1);

    const callUrl = (global.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(callUrl).toContain("client=gtx");
    expect(callUrl).toContain("sl=en");
    expect(callUrl).toContain("tl=ml");
    expect(callUrl).toContain("q=Hello");
  });

  it("batches multiple cues into a single request with delimiters and extracts each correctly", async () => {
    const mockCues: SubtitleCue[] = [
      {
        id: 1,
        startTime: "00:00:01,000",
        endTime: "00:00:02,000",
        startSeconds: 1,
        endSeconds: 2,
        originalText: "Hello",
        translatedText: "",
      },
      {
        id: 2,
        startTime: "00:00:02,500",
        endTime: "00:00:04,000",
        startSeconds: 2.5,
        endSeconds: 4,
        originalText: "How are you?",
        translatedText: "",
      },
      {
        id: 3,
        startTime: "00:00:04,500",
        endTime: "00:00:06,000",
        startSeconds: 4.5,
        endSeconds: 6,
        originalText: "Goodbye",
        translatedText: "",
      },
    ];

    // Simulated Google Translate response preserving delimiters
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        [
          ["[[--- 1 ---]]\n", "[[---1---]]\n"],
          ["ഹലോ\n\n", "Hello\n\n"],
          ["[[--- 2 ---]]\n", "[[---2---]]\n"],
          ["സുഖമാണോ?\n\n", "How are you?\n\n"],
          ["[[--- 3 ---]]\n", "[[---3---]]\n"],
          ["വിട", "Goodbye"],
        ],
        null,
        "en",
      ],
    } as unknown as Response);

    const result = await translateWithFreeEngine(mockCues, "auto", "ml");

    // Only 1 fetch call for 3 cues instead of 3 calls!
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(result.cues).toHaveLength(3);
    expect(result.cues[0].translatedText).toBe("ഹലോ");
    expect(result.cues[1].translatedText).toBe("സുഖമാണോ?");
    expect(result.cues[2].translatedText).toBe("വിട");
    expect(result.cues.every((c) => c.status === "completed")).toBe(true);
  });

  it("handles empty cue text without making fetch calls for it", async () => {
    const mockCues: SubtitleCue[] = [
      {
        id: 1,
        startTime: "00:00:01,000",
        endTime: "00:00:02,000",
        startSeconds: 1,
        endSeconds: 2,
        originalText: "   ",
        translatedText: "",
      },
    ];

    global.fetch = vi.fn();

    const result = await translateWithFreeEngine(mockCues, "auto", "es");

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.cues[0].translatedText).toBe("");
    expect(result.cues[0].status).toBe("completed");
  });

  it("retries on HTTP 429 and succeeds when endpoint recovers", async () => {
    const mockCues: SubtitleCue[] = [
      {
        id: 1,
        startTime: "00:00:01,000",
        endTime: "00:00:02,000",
        startSeconds: 1,
        endSeconds: 2,
        originalText: "Welcome",
        translatedText: "",
      },
    ];

    // First call returns 429, second call returns 200 OK
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
      } as unknown as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [[["സ്വാഗതം", "Welcome"]], null, "en"],
      } as unknown as Response);

    const result = await translateWithFreeEngine(mockCues, "en", "ml");

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(result.cues[0].translatedText).toBe("സ്വാഗതം");
    expect(result.cues[0].status).toBe("completed");
  });

  it("masks errors safely and prevents leaking internal endpoints or status codes (OWASP CWE-209)", async () => {
    const mockCues: SubtitleCue[] = [
      {
        id: 99,
        startTime: "00:00:01,000",
        endTime: "00:00:02,000",
        startSeconds: 1,
        endSeconds: 2,
        originalText: "Secret Text",
        translatedText: "",
      },
    ];

    // Continuous 429 failure
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
    } as unknown as Response);

    const result = await translateWithFreeEngine(mockCues, "en", "es");

    expect(result.cues[0].status).toBe("error");
    expect(result.cues[0].translatedText).toBe("Secret Text"); // Safe fallback to original

    // Crucial security checks: No internal URLs, HTTP codes or sensitive technical strings
    const errorMessage = result.cues[0].error || "";
    expect(errorMessage).not.toContain("429");
    expect(errorMessage).not.toContain("500");
    expect(errorMessage).not.toContain("HTTP");
    expect(errorMessage).not.toContain("googleapis.com");
    expect(errorMessage).not.toContain("gtx");
    expect(errorMessage).toBe("Translation temporarily unavailable. Please try again in a few moments.");

    if (result.errors && result.errors.length > 0) {
      for (const err of result.errors) {
        expect(err).not.toContain("429");
        expect(err).not.toContain("googleapis.com");
        expect(err).not.toContain("HTTP error");
      }
    }
  });
});
