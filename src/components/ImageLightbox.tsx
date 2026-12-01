"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "lucide-react";

interface ImageLightboxProps {
  src: string;
  alt: string;
  open: boolean;
  sourceRef: React.RefObject<HTMLImageElement | null>;
  onClose: () => void;
}

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

function getFlipTransform(
  fromRect: DOMRect,
  toRect: DOMRect
): { dx: number; dy: number; scale: number } {
  const fromCenterX = fromRect.left + fromRect.width / 2;
  const fromCenterY = fromRect.top + fromRect.height / 2;
  const toCenterX = toRect.left + toRect.width / 2;
  const toCenterY = toRect.top + toRect.height / 2;

  const dx = fromCenterX - toCenterX;
  const dy = fromCenterY - toCenterY;
  const scaleX = toRect.width > 0 ? fromRect.width / toRect.width : 1;
  const scaleY = toRect.height > 0 ? fromRect.height / toRect.height : 1;
  const scale = Math.min(scaleX, scaleY) || 1;

  return { dx, dy, scale };
}

export function ImageLightbox({
  src,
  alt,
  open,
  sourceRef,
  onClose,
}: ImageLightboxProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const isClosingRef = useRef(false);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const backdrop = backdropRef.current;
    const img = imgRef.current;
    const sourceEl = sourceRef.current;

    if (!img || !backdrop) {
      onClose();
      return;
    }

    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 200,
      easing: EASE_OUT,
      fill: "forwards",
    });

    if (prefersReducedMotion || !sourceEl) {
      const fade = img.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 180,
        easing: EASE_OUT,
        fill: "forwards",
      });
      fade.onfinish = () => onClose();
      return;
    }

    const fromRect = sourceEl.getBoundingClientRect();
    const toRect = img.getBoundingClientRect();
    const { dx, dy, scale } = getFlipTransform(fromRect, toRect);

    const anim = img.animate(
      [
        { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
        {
          transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
          opacity: 0.9,
        },
      ],
      {
        duration: 220,
        easing: EASE_OUT,
        fill: "forwards",
      }
    );
    anim.onfinish = () => onClose();
  }, [onClose, sourceRef]);

  useEffect(() => {
    if (!open) return;
    isClosingRef.current = false;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, handleClose]);

  useLayoutEffect(() => {
    if (!open) return;

    const backdrop = backdropRef.current;
    const img = imgRef.current;
    const sourceEl = sourceRef.current;
    if (!backdrop || !img) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 220,
      easing: EASE_OUT,
      fill: "both",
    });

    if (prefersReducedMotion || !sourceEl) {
      img.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 180,
        easing: EASE_OUT,
        fill: "both",
      });
      return;
    }

    const fromRect = sourceEl.getBoundingClientRect();
    const toRect = img.getBoundingClientRect();
    const { dx, dy, scale } = getFlipTransform(fromRect, toRect);

    img.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
        { transform: "translate(0px, 0px) scale(1)" },
      ],
      {
        duration: 280,
        easing: EASE_OUT,
        fill: "both",
      }
    );
  }, [open, sourceRef]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        ref={backdropRef}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        onClick={handleClose}
      />

      <button
        type="button"
        onClick={handleClose}
        aria-label="Close image preview"
        className="fixed top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 text-foreground border backdrop-blur-sm transition-transform duration-150 ease-[var(--ease-out)] hover:bg-background active:scale-95"
      >
        <XIcon className="h-4 w-4" />
      </button>

      <img
        ref={imgRef}
        src={src}
        alt={alt}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 h-[85vh] w-auto max-w-[90vw] rounded-xl object-contain will-change-transform select-none"
      />
    </div>,
    document.body
  );
}
