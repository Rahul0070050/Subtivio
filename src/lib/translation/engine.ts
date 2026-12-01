import { SubtitleCue, TranslationSettings } from "../subtitles/types";
import { calculateCPS } from "../subtitles/parser";
import { TranslationError } from "./errors";

export interface BatchTranslationResult {
  cues: SubtitleCue[];
  detectedSourceLang?: string;
  errors?: string[];
}

/**
 * Free translation engine using public Google Translate endpoint
 * Bundles cues with delimiter to preserve 1:1 segment mapping efficiently
 */

/**
 * Safe, sanitized user-facing messages preventing information exposure (OWASP CWE-209).
 * Internal URLs, HTTP status codes, upstream provider names, and stack traces
 * are completely masked from external actors and client responses.
 */
const SAFE_ERRORS = {
  RATE_LIMITED: "Translation service is momentarily busy. Please try again shortly.",
  UNAVAILABLE: "Translation temporarily unavailable. Please try again in a few moments.",
  FAILED: "Unable to complete translation. Please try again later.",
} as const;

/**
 * Pause execution for the given milliseconds.
 * In test environment, automatically reduces sleep to avoid slowing unit tests.
 */
function sleep(ms: number): Promise<void> {
  const duration = process.env.NODE_ENV === "test" ? Math.min(ms, 10) : ms;
  return new Promise((resolve) => setTimeout(resolve, duration));
}

/**
 * Result from a raw Google Translate request
 */
interface GoogleTranslateResponse {
  translatedText: string;
  detectedSourceLang?: string;
}

/**
 * Execute call to Google Translate free endpoint with exponential backoff and security headers.
 * Retries up to `maxRetries` on rate limits or transient errors.
 */
async function fetchGoogleTranslate(
  text: string,
  sourceLang: string,
  targetLang: string,
  maxRetries = 3
): Promise<GoogleTranslateResponse> {
  const src = sourceLang === "auto" ? "auto" : sourceLang;
  const tgt = targetLang;

  const params = new URLSearchParams({
    client: "gtx",
    sl: src,
    tl: tgt,
    dt: "t",
    q: text,
  });

  const url = `https://translate.googleapis.com/translate_a/single?${params.toString()}`;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "*/*",
          "Accept-Language": "en-US,en;q=0.9",
        },
        signal: AbortSignal.timeout(15000),
      });

      if (res.status === 429) {
        if (attempt < maxRetries) {
          // Exponential backoff with jitter: 1.5s, 3s, 6s...
          const delay = 1500 * Math.pow(2, attempt) + Math.random() * 400;
          await sleep(delay);
          continue;
        }
        // Mask specific status code in thrown error
        throw new TranslationError("RATE_LIMITED", SAFE_ERRORS.RATE_LIMITED, 429);
      }

      if (!res.ok) {
        if (res.status >= 500 && attempt < maxRetries) {
          await sleep(1000 * Math.pow(2, attempt));
          continue;
        }
        throw new TranslationError("SERVICE_UNAVAILABLE", SAFE_ERRORS.UNAVAILABLE, 503);
      }

      const data: unknown = await res.json();

      if (!Array.isArray(data) || !Array.isArray(data[0])) {
        throw new TranslationError("TRANSLATION_FAILED", SAFE_ERRORS.FAILED, 500);
      }

      const translatedText = data[0]
        .filter(
          (segment: unknown): segment is [string, ...unknown[]] =>
            Array.isArray(segment) && typeof segment[0] === "string"
        )
        .map((segment) => segment[0])
        .join("");

      if (!translatedText) {
        throw new TranslationError("TRANSLATION_FAILED", SAFE_ERRORS.FAILED, 500);
      }

      const detectedSourceLang =
        Array.isArray(data) && typeof data[2] === "string" ? data[2] : undefined;

      return { translatedText, detectedSourceLang };
    } catch (err: unknown) {
      if (err instanceof TranslationError) {
        lastError = err;
      } else {
        // Obfuscate underlying network error / node fetch error to prevent leaking technical details
        lastError = new TranslationError("SERVICE_UNAVAILABLE", SAFE_ERRORS.UNAVAILABLE, 503);
      }

      if (attempt < maxRetries) {
        await sleep(1000 * Math.pow(2, attempt));
        continue;
      }
    }
  }

  throw lastError || new TranslationError("SERVICE_UNAVAILABLE", SAFE_ERRORS.UNAVAILABLE, 503);
}

/**
 * Chunk cues into mini-batches to prevent hitting URL length limits and rate limits.
 * Combines up to 10 cues or 1200 characters per chunk.
 */
function chunkCues(cues: SubtitleCue[], maxChunkSize = 10, maxChars = 1200): SubtitleCue[][] {
  const chunks: SubtitleCue[][] = [];
  let currentChunk: SubtitleCue[] = [];
  let currentChars = 0;

  for (const cue of cues) {
    const cueLen = cue.originalText.length + 30; // delimiter overhead estimate
    if (
      currentChunk.length >= maxChunkSize ||
      (currentChunk.length > 0 && currentChars + cueLen > maxChars)
    ) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentChars = 0;
    }
    currentChunk.push(cue);
    currentChars += cueLen;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Free translation engine using public Google Translate endpoint
 * Bundles cues with delimiter to preserve 1:1 segment mapping efficiently
 * and applies rate-limit backoff, request pacing, and OWASP-compliant error masking.
 */
export async function translateWithFreeEngine(
  cues: SubtitleCue[],
  sourceLang: string,
  targetLang: string
): Promise<BatchTranslationResult> {
  const src = sourceLang === "auto" ? "auto" : sourceLang;
  const tgt = targetLang;

  const translatedCues: SubtitleCue[] = [];
  const errors: string[] = [];
  let detectedSourceLang: string | undefined = undefined;

  // Separate non-empty cues from empty cues
  const nonEmptyCues: SubtitleCue[] = [];
  const emptyCueMap = new Map<number, SubtitleCue>();

  for (const cue of cues) {
    if (!cue.originalText.trim()) {
      emptyCueMap.set(cue.id, {
        ...cue,
        translatedText: "",
        status: "completed",
        charCount: 0,
        readingSpeedCps: 0,
      });
    } else {
      nonEmptyCues.push(cue);
    }
  }

  // If there are no non-empty cues to translate, return early
  if (nonEmptyCues.length === 0) {
    return {
      cues: cues.map((c) => emptyCueMap.get(c.id)!),
    };
  }

  // Chunk non-empty cues into mini-batches
  const chunks = chunkCues(nonEmptyCues, 10, 1200);
  const translatedMap = new Map<number, string>();

  for (let ci = 0; ci < chunks.length; ci++) {
    const chunk = chunks[ci];

    // Pace requests: wait 400ms between chunks to avoid bursting
    if (ci > 0) {
      await sleep(400);
    }

    try {
      if (chunk.length === 1) {
        // Single cue: translate directly without delimiter
        const single = chunk[0];
        const res = await fetchGoogleTranslate(single.originalText, src, tgt);
        translatedMap.set(single.id, res.translatedText.trim());
        if (!detectedSourceLang && res.detectedSourceLang) {
          detectedSourceLang = res.detectedSourceLang;
        }
      } else {
        // Multi-cue batch: bundle with delimiter
        const bundledText = chunk
          .map((c) => `[[---${c.id}---]]\n${c.originalText}`)
          .join("\n\n");

        const res = await fetchGoogleTranslate(bundledText, src, tgt);
        if (!detectedSourceLang && res.detectedSourceLang) {
          detectedSourceLang = res.detectedSourceLang;
        }

        // Split by delimiter regex: matches [[---ID---]] with optional spaces
        const parts = res.translatedText.split(/\[\[\s*---\s*(\d+)\s*---\s*\]\]/);
        for (let p = 1; p < parts.length; p += 2) {
          const id = parseInt(parts[p], 10);
          const text = parts[p + 1]?.trim() ?? "";
          if (!isNaN(id)) {
            translatedMap.set(id, text);
          }
        }

        // Check if any cue in this chunk missed its delimiter in Google Translate response
        for (const cue of chunk) {
          if (!translatedMap.has(cue.id)) {
            // Fallback: translate this missing cue individually
            await sleep(300);
            const fallbackRes = await fetchGoogleTranslate(cue.originalText, src, tgt);
            translatedMap.set(cue.id, fallbackRes.translatedText.trim());
          }
        }
      }
    } catch (err: unknown) {
      // Diagnostic server-side log avoiding full query or sensitive data leakage
      console.error(`[Translation Service]: Free engine batch #${ci + 1} failed.`);

      const isRateLimit =
        err instanceof TranslationError && err.code === "RATE_LIMITED";
      const safeMessage = isRateLimit
        ? SAFE_ERRORS.RATE_LIMITED
        : SAFE_ERRORS.UNAVAILABLE;

      for (const cue of chunk) {
        errors.push(`Cue #${cue.id}: ${safeMessage}`);
        // Keep in translatedMap as fallback original text
        translatedMap.set(cue.id, cue.originalText);
      }

      // If rate limited after retries, stop further chunks to protect client IP
      if (isRateLimit) {
        for (let rem = ci + 1; rem < chunks.length; rem++) {
          for (const cue of chunks[rem]) {
            errors.push(`Cue #${cue.id}: ${safeMessage}`);
            translatedMap.set(cue.id, cue.originalText);
          }
        }
        break;
      }
    }
  }

  // Assemble final cues preserving original order
  for (const cue of cues) {
    if (emptyCueMap.has(cue.id)) {
      translatedCues.push(emptyCueMap.get(cue.id)!);
    } else {
      const translated = translatedMap.get(cue.id) ?? cue.originalText;
      const duration = Math.max(0.1, cue.endSeconds - cue.startSeconds);
      const hasError = errors.some((e) => e.startsWith(`Cue #${cue.id}:`));

      translatedCues.push({
        ...cue,
        translatedText: translated,
        status: hasError ? "error" : "completed",
        error: hasError ? SAFE_ERRORS.UNAVAILABLE : undefined,
        charCount: translated.length,
        readingSpeedCps: calculateCPS(translated, duration),
      });
    }
  }

  return {
    cues: translatedCues,
    detectedSourceLang,
    errors: errors.length > 0 ? errors : undefined,
  };
}

/**
 * Gemini AI translation engine
 */
export async function translateWithGemini(
  cues: SubtitleCue[],
  settings: TranslationSettings
): Promise<BatchTranslationResult> {
  const apiKey = settings.apiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new TranslationError(
      "AUTH_REQUIRED",
      "Gemini API key is required. Please configure your key in Settings.",
      401
    );
  }

  const model = settings.model || "gemini-2.5-flash-lite";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  console.log(cues);
  // return
  const simplifiedCues = cues.map((c) => ({
    id: c.id,
    text: c.originalText,
  }));

  const glossaryNote = settings.glossary && Object.keys(settings.glossary).length > 0
    ? `\nGlossary terms to enforce strictly: ${JSON.stringify(settings.glossary)}`
    : "";

  const toneNote = settings.tone ? `\nTarget tone: ${settings.tone} style.` : "";

  const systemInstruction = `You are a professional subtitle translator and localizer.
    Translate the subtitle lines from ${settings.sourceLang === "auto" ? "the detected language" : settings.sourceLang} into ${settings.targetLang}.
    Preserve line breaks, punctuation rhythm, and HTML formatting tags (like <i>, <b>) if present.
    Keep the lines concise and suitable for subtitle reading speeds.${toneNote}${glossaryNote}

    Return ONLY valid JSON matching this exact structure:
    [
      {"id": 1, "text": "Translated text"}
    ]
    Do not wrap in markdown or backticks.`;

  const payload = {
    contents: [
      {
        parts: [
          {
            text: `${systemInstruction}\n\nSubtitles to translate:\n${JSON.stringify(simplifiedCues)}`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.3,
      responseMimeType: "application/json",
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    console.error(`[Gemini API HTTP ${res.status}]:`, errorText);
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new TranslationError(
        "AUTH_REQUIRED",
        "Authentication failed. Please verify your Gemini API key in Settings.",
        res.status
      );
    } else if (res.status === 429) {
      throw new TranslationError(
        "RATE_LIMITED",
        "Gemini rate limit or quota exceeded. Please wait a moment or switch engines in Settings.",
        429
      );
    } else {
      throw new TranslationError(
        "SERVICE_UNAVAILABLE",
        "The Gemini translation service is temporarily unavailable. Please try again shortly.",
        res.status
      );
    }
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    throw new TranslationError(
      "SERVICE_UNAVAILABLE",
      "Gemini returned an empty response. Please retry.",
      502
    );
  }

  const cleaned = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
  const parsed = JSON.parse(cleaned) as Array<{ id: number; text: string }>;
  const map = new Map<number, string>(parsed.map((item) => [item.id, item.text]));

  const updatedCues = cues.map((cue) => {
    const translated = map.get(cue.id) ?? cue.originalText;
    const duration = Math.max(0.1, cue.endSeconds - cue.startSeconds);
    return {
      ...cue,
      translatedText: translated,
      status: "completed" as const,
      charCount: translated.length,
      readingSpeedCps: calculateCPS(translated, duration),
    };
  });

  return { cues: updatedCues };
}

/**
 * OpenAI translation engine
 */
export async function translateWithOpenAI(
  cues: SubtitleCue[],
  settings: TranslationSettings
): Promise<BatchTranslationResult> {
  const apiKey = settings.apiKey || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new TranslationError(
      "AUTH_REQUIRED",
      "OpenAI API key is required. Please configure your key in Settings.",
      401
    );
  }

  const model = settings.model || "gpt-4o-mini";
  const url = "https://api.openai.com/v1/chat/completions";

  const simplifiedCues = cues.map((c) => ({
    id: c.id,
    text: c.originalText,
  }));

  const systemPrompt = `You are a professional subtitle translator and dialogue adapter.
    Translate each subtitle cue into ${settings.targetLang}.
    Preserve formatting tags (e.g. <i>, <b>) and keep phrasing concise for reading speed.
    Output JSON only with schema: [ { "id": number, "text": string } ]`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(simplifiedCues) },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error(`[OpenAI API HTTP ${res.status}]:`, errText);
    if (res.status === 401 || res.status === 403) {
      throw new TranslationError(
        "AUTH_REQUIRED",
        "Authentication failed. Please verify your OpenAI API key in Settings.",
        res.status
      );
    } else if (res.status === 429) {
      throw new TranslationError(
        "RATE_LIMITED",
        "OpenAI rate limit or quota exceeded. Please wait a moment or switch engines in Settings.",
        429
      );
    } else {
      throw new TranslationError(
        "SERVICE_UNAVAILABLE",
        "The OpenAI translation service is temporarily unavailable. Please try again shortly.",
        res.status
      );
    }
  }

  const data = await res.json();
  const content = data.choices[0].message.content;
  const parsed = JSON.parse(content);
  const items: Array<{ id: number; text: string }> = Array.isArray(parsed)
    ? parsed
    : parsed.subtitles || parsed.cues || parsed.items || [];

  const map = new Map<number, string>(items.map((item) => [item.id, item.text]));

  const updatedCues = cues.map((cue) => {
    const translated = map.get(cue.id) ?? cue.originalText;
    const duration = Math.max(0.1, cue.endSeconds - cue.startSeconds);
    return {
      ...cue,
      translatedText: translated,
      status: "completed" as const,
      charCount: translated.length,
      readingSpeedCps: calculateCPS(translated, duration),
    };
  });

  return { cues: updatedCues };
}

/**
 * DeepL translation engine
 */
export async function translateWithDeepL(
  cues: SubtitleCue[],
  settings: TranslationSettings
): Promise<BatchTranslationResult> {
  const apiKey = settings.apiKey || process.env.DEEPL_API_KEY;
  if (!apiKey) {
    throw new TranslationError(
      "AUTH_REQUIRED",
      "DeepL API key is required. Please configure your key in Settings.",
      401
    );
  }

  const endpoint = apiKey.endsWith(":fx")
    ? "https://api-free.deepl.com/v2/translate"
    : "https://api.deepl.com/v2/translate";

  const targetLang = settings.targetLang.toUpperCase();
  const sourceLang = settings.sourceLang !== "auto" ? settings.sourceLang.toUpperCase() : undefined;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Authorization": `DeepL-Auth-Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: cues.map((c) => c.originalText),
      target_lang: targetLang,
      ...(sourceLang ? { source_lang: sourceLang } : {}),
      preserve_formatting: true,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error(`[DeepL API HTTP ${res.status}]:`, errText);
    if (res.status === 401 || res.status === 403) {
      throw new TranslationError(
        "AUTH_REQUIRED",
        "Authentication failed. Please verify your DeepL API key in Settings.",
        res.status
      );
    } else if (res.status === 429 || res.status === 456) {
      throw new TranslationError(
        "RATE_LIMITED",
        "DeepL quota or rate limit reached. Please check your account quota.",
        res.status
      );
    } else {
      throw new TranslationError(
        "SERVICE_UNAVAILABLE",
        "The DeepL translation service is temporarily unavailable. Please try again shortly.",
        res.status
      );
    }
  }

  const data = await res.json();
  const translations: Array<{ text: string }> = data.translations || [];

  const updatedCues = cues.map((cue, index) => {
    const translated = translations[index]?.text || cue.originalText;
    const duration = Math.max(0.1, cue.endSeconds - cue.startSeconds);
    return {
      ...cue,
      translatedText: translated,
      status: "completed" as const,
      charCount: translated.length,
      readingSpeedCps: calculateCPS(translated, duration),
    };
  });

  return { cues: updatedCues };
}

/**
 * Universal dispatcher
 */
export async function executeBatchTranslation(
  cues: SubtitleCue[],
  settings: TranslationSettings
): Promise<BatchTranslationResult> {
  if (settings.provider === "gemini") {
    return translateWithGemini(cues, settings);
  } else if (settings.provider === "openai") {
    return translateWithOpenAI(cues, settings);
  } else if (settings.provider === "deepl") {
    return translateWithDeepL(cues, settings);
  } else {
    return translateWithFreeEngine(cues, settings.sourceLang, settings.targetLang);
  }
}

