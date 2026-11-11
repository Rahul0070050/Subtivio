import { describe, it, expect } from "vitest";
import { confirmModal } from "../ConfirmDialog";

describe("confirmModal functionality", () => {
  it("creates a promise that resolves false when replaced by another confirmation", async () => {
    const firstPromise = confirmModal({
      title: "First Confirmation",
      description: "First dialog",
      confirmText: "Yes",
      cancelText: "No",
    });

    expect(firstPromise).toBeInstanceOf(Promise);

    // Opening a second confirmation automatically resolves the previous pending one to false
    const secondPromise = confirmModal({
      title: "Second Confirmation",
      description: "Second dialog",
    });

    const firstResult = await firstPromise;
    expect(firstResult).toBe(false);
    expect(secondPromise).toBeInstanceOf(Promise);
  });
});
