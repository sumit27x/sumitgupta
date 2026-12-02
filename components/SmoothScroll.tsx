"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import AOS from "aos";
import "aos/dist/aos.css";

export default function SmoothScroll({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    AOS.init({ duration: 800, easing: "ease-out-cubic", once: true, offset: 80 });

    const lenis = new Lenis({
      lerp: 0.02,
      wheelMultiplier: 0.9,
      smoothWheel: true,
      autoRaf: true,
    });

    // While the page is moving, ignore the mouse: otherwise cards sliding under a
    // parked cursor fire hover effects (e.g. mounting WebGL in Approach cards),
    // which causes the random "break" in the middle of a smooth scroll.
    const root = document.documentElement;
    let scrolling = false;
    let stopTimer: ReturnType<typeof setTimeout>;
    lenis.on("scroll", () => {
      if (!scrolling) {
        scrolling = true;
        root.classList.add("is-scrolling");
      }
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => {
        scrolling = false;
        root.classList.remove("is-scrolling");
      }, 120);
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
      clearTimeout(stopTimer);
      root.classList.remove("is-scrolling");
      mo.disconnect();
      io.disconnect();
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
