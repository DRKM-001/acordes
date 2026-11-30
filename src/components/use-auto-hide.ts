"use client";

import { useEffect } from "react";

/**
 * Performance view: hide the controls (anything with .perform-chrome) after a few idle seconds
 * or when scrolling down; show them again on a tap, a scroll up, a mouse move or a key press.
 * Taps on links, buttons and form fields never toggle.
 */
export function useAutoHideChrome(enabled = true, idleMs = 3500) {
  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastY = window.scrollY;
    const hidden = () => root.dataset.chrome === "hidden";
    const hide = () => {
      root.dataset.chrome = "hidden";
    };
    const show = () => {
      delete root.dataset.chrome;
      if (timer) clearTimeout(timer);
      timer = setTimeout(hide, idleMs);
    };
    const interactive = (t: EventTarget | null) =>
      t instanceof Element &&
      !!t.closest("a, button, select, input, textarea, label, .perform-chrome");

    const onClick = (e: MouseEvent) => {
      if (interactive(e.target)) return show();
      if (hidden()) show();
      else {
        if (timer) clearTimeout(timer);
        hide();
      }
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastY + 6) hide();
      else if (y < lastY - 6) show();
      lastY = y;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") show();
    };

    show();
    window.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove);
    window.addEventListener("keydown", show);
    return () => {
      if (timer) clearTimeout(timer);
      delete root.dataset.chrome;
      window.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", show);
    };
  }, [enabled, idleMs]);
}
