import { clsx, type ClassValue } from "clsx"
import { format } from "date-fns"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCompactTime(
  input: Date | string | number,
  now: Date = new Date()
): string {
  const date = input instanceof Date ? input : new Date(input);
  const diffSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffSeconds < 45) return "now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;

  return date.getFullYear() === now.getFullYear()
    ? format(date, "MMM d")
    : format(date, "MMM d, yyyy");
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0";
  if (value < 1000) return String(Math.floor(value));

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function getFeedImageUrl(url: string, width = 640): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "images.unsplash.com") {
      parsed.searchParams.set("w", String(width));
      parsed.searchParams.set("q", "75");
      parsed.searchParams.set("auto", "format");
      return parsed.toString();
    }
  } catch {
    // Return original URL if parsing fails
  }
  return url;
}

/**
 * Validates and normalizes an external website URL, allowing only http(s) schemes.
 * Returns null for empty or unsafe URLs (e.g. javascript:, data:, vbscript:).
 */
export function sanitizeExternalUrl(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const normalized = parsed.toString();
    if (
      parsed.pathname === "/" &&
      !parsed.search &&
      !parsed.hash &&
      !candidate.endsWith("/")
    ) {
      return normalized.slice(0, -1);
    }
    return normalized;
  } catch {
    return null;
  }
}
