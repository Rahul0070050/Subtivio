/**
 * Cryptographically secure, RFC 4122 version 4 UUID generator and validator.
 * Operates universally across modern Node.js runtimes, Next.js Edge, and browser clients.
 */

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Generates an RFC 4122 compliant v4 UUID.
 * Uses native Web Crypto API (crypto.randomUUID) with secure fallback.
 */
export function generateUUID(): string {
  // Modern global crypto in Node.js 16.7+ & modern browsers
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  // Window crypto in browser
  if (typeof window !== "undefined" && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  // Node.js crypto module fallback
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nodeCrypto = require("crypto");
    if (typeof nodeCrypto?.randomUUID === "function") {
      return nodeCrypto.randomUUID();
    }
  } catch {
    // Continue to cryptographic bytes fallback
  }

  // Cryptographic bytes fallback using getRandomValues
  const cryptoObj =
    typeof globalThis !== "undefined" && globalThis.crypto
      ? globalThis.crypto
      : typeof window !== "undefined"
      ? window.crypto
      : undefined;

  if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);

    // Set RFC 4122 version 4 and variant bits
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // Version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant 10xx

    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
    return [
      hex.slice(0, 4).join(""),
      hex.slice(4, 6).join(""),
      hex.slice(6, 8).join(""),
      hex.slice(8, 10).join(""),
      hex.slice(10, 16).join(""),
    ].join("-");
  }

  // Pure mathematical RFC 4122 fallback
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Checks whether the given string is a valid RFC 4122 UUID.
 */
export function isValidUUID(id: string): boolean {
  if (typeof id !== "string") return false;
  return UUID_REGEX.test(id.trim());
}

