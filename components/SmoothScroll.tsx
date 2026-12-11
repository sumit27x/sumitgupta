"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import AOS from "aos";
import "aos/dist/aos.css";

function scrollsInside(node: Element): boolean {
  for (
    let el: Element | null = node;
    el && el !== document.body && el !== document.documentElement;
    el = el.parentElement
  ) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1)
      return true;
  }
  return false;
}

export default function SmoothScroll({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    AOS.init({ duration: 800, easing: "ease-out-cubic", once: true, offset: 80 });

    const lenis = new Lenis({
      // Same settings as the mithibai-website reference
      duration: 1.1,
      smoothWheel: true,
      // Let nested scrollable boxes scroll natively instead of being hijacked by Lenis
      prevent: scrollsInside,
      autoRaf: true,
    });

    // Once images / fonts finish loading, re-measure so Lenis and AOS use the real page height.
    const onLoad = () => {
      lenis.resize();
      AOS.refresh();
    };
    window.addEventListener("load", onLoad);

    // Pause infinite CSS animations (spinning borders, gradient blobs) while
    // they are off screen, so scrolling stays at a steady 60fps.
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const state = entry.isIntersecting ? "running" : "paused";
          const host = entry.target as HTMLElement;
          host
            .querySelectorAll<HTMLElement>('[class*="animate-"]')
            .forEach((el) => {
              el.style.animationPlayState = state;
            });
        });
      },
      { rootMargin: "100px" }
    );

    const seen = new WeakSet<Element>();
    const scan = () => {
      document.querySelectorAll('[class*="animate-"]').forEach((el) => {
        const host = el.parentElement;
        if (host && !seen.has(host)) {
          seen.add(host);
          io.observe(host);
        }
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("load", onLoad);
      mo.disconnect();
      io.disconnect();
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
