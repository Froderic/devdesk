import { describe, expect, it } from "vitest";
import { statusColor } from "./status";

describe("statusColor", () => {
  it.each([
    ["OPEN", "info"],
    ["IN_PROGRESS", "warning"],
    ["IN_REVIEW", "secondary"],
    ["RESOLVED", "success"],
    ["CLOSED", "default"],
  ] as const)("%s → %s", (status, color) => {
    expect(statusColor(status)).toBe(color);
  });
});
