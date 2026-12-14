import { describe, expect, it } from "bun:test";
import {
  cn,
  formatCompactNumber,
  formatCompactTime,
  sanitizeExternalUrl,
} from "@/lib/utils";

describe("cn utility", () => {
  it("returns empty string with no inputs or only falsy inputs", () => {
    expect(cn()).toBe("");
    expect(cn(false, null, undefined, "")).toBe("");
  });

  it("joins multiple class names", () => {
    expect(cn("flex", "items-center", "gap-2")).toBe("flex items-center gap-2");
  });

  it("handles conditional object and array inputs", () => {
    expect(
      cn(["px-2", false && "hidden"], { "font-bold": true, italic: false })
    ).toBe("px-2 font-bold");
  });

  it("merges conflicting Tailwind utility classes, keeping the latest", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
    expect(cn("text-red-500", "text-blue-600")).toBe("text-blue-600");
    expect(cn("bg-card text-sm", "bg-primary")).toBe("text-sm bg-primary");
  });
});

describe("formatCompactTime utility", () => {
  const now = new Date("2026-12-01T12:00:00Z");

  it("formats seconds as 'now'", () => {
    expect(formatCompactTime(new Date("2026-12-01T11:59:30Z"), now)).toBe("now");
  });

  it("formats minutes, hours, and days concisely", () => {
    expect(formatCompactTime(new Date("2026-12-01T11:45:00Z"), now)).toBe("15m");
    expect(formatCompactTime(new Date("2026-12-01T09:00:00Z"), now)).toBe("3h");
    expect(formatCompactTime(new Date("2026-11-29T12:00:00Z"), now)).toBe("2d");
  });

  it("formats same-year dates as 'MMM d' and older years as 'MMM d, yyyy'", () => {
    expect(formatCompactTime(new Date("2026-10-15T12:00:00Z"), now)).toBe(
      "Oct 15"
    );
    expect(formatCompactTime(new Date("2024-12-01T12:00:00Z"), now)).toBe(
      "Dec 1, 2024"
    );
  });
});

describe("formatCompactNumber utility", () => {
  it("formats small numbers and compact K/M numbers", () => {
    expect(formatCompactNumber(0)).toBe("0");
    expect(formatCompactNumber(123)).toBe("123");
    expect(formatCompactNumber(9800)).toBe("9.8K");
    expect(formatCompactNumber(1500000)).toBe("1.5M");
  });
});

describe("sanitizeExternalUrl utility", () => {
  it("accepts http and https URLs and normalizes bare domains", () => {
    expect(sanitizeExternalUrl("https://alice.dev")).toBe("https://alice.dev");
    expect(sanitizeExternalUrl("http://example.com/path")).toBe(
      "http://example.com/path"
    );
    expect(sanitizeExternalUrl("alice.dev")).toBe("https://alice.dev");
  });

  it("rejects empty values and dangerous schemes", () => {
    expect(sanitizeExternalUrl("")).toBeNull();
    expect(sanitizeExternalUrl(null)).toBeNull();
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeExternalUrl("vbscript:msgbox(1)")).toBeNull();
  });
});
