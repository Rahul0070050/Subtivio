import { describe, it, expect } from "vitest";
import { generateUUID, isValidUUID } from "../uuid";

describe("UUID Generator and Validator", () => {
  it("generates a valid RFC 4122 v4 UUID string", () => {
    const uuid = generateUUID();
    expect(typeof uuid).toBe("string");
    expect(uuid.length).toBe(36);
    expect(isValidUUID(uuid)).toBe(true);
  });

  it("generates unique UUIDs on subsequent invocations", () => {
    const set = new Set<string>();
    for (let i = 0; i < 50; i++) {
      set.add(generateUUID());
    }
    expect(set.size).toBe(50);
  });

  it("validates RFC 4122 compliance correctly", () => {
    // Valid standard v4 UUIDs
    expect(isValidUUID("f47ac10b-58cc-4372-a567-0e02b2c3d479")).toBe(true);
    expect(isValidUUID("00000000-0000-4000-8000-000000000000")).toBe(true);
    expect(isValidUUID("123e4567-e89b-12d3-a456-426614174000")).toBe(true);

    // Invalid non-UUID strings
    expect(isValidUUID("sub_1234567")).toBe(false);
    expect(isValidUUID("1731349000000")).toBe(false);
    expect(isValidUUID("not-a-uuid")).toBe(false);
    expect(isValidUUID("")).toBe(false);
  });
});

