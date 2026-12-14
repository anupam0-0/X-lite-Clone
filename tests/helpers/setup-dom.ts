import { expect } from "bun:test";
import { Window } from "happy-dom";

const win = new Window({ url: "http://localhost:3000/" });

const globals: Record<string, unknown> = {
  window: win,
  document: win.document,
  navigator: win.navigator,
  location: win.location,
  HTMLElement: win.HTMLElement,
  Element: win.Element,
  Node: win.Node,
  Text: win.Text,
  DocumentFragment: win.DocumentFragment,
  Event: win.Event,
  CustomEvent: win.CustomEvent,
  MouseEvent: win.MouseEvent,
  KeyboardEvent: win.KeyboardEvent,
  MutationObserver: win.MutationObserver,
  getComputedStyle: win.getComputedStyle.bind(win),
  requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
};

for (const [key, value] of Object.entries(globals)) {
  if (key === "window" || key === "document" || !(key in globalThis)) {
    Object.defineProperty(globalThis, key, {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }
}

if (!("IntersectionObserver" in globalThis)) {
  class MockIntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(globalThis, "IntersectionObserver", {
    value: MockIntersectionObserver,
    writable: true,
    configurable: true,
  });
}

const rawMatchers = await import("@testing-library/jest-dom/matchers");
const matchers =
  typeof rawMatchers.default === "object" && rawMatchers.default !== null
    ? rawMatchers.default
    : rawMatchers;
expect.extend(matchers as unknown as Parameters<typeof expect.extend>[0]);
