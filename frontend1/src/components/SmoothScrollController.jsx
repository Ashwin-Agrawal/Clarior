import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Provides subtle momentum-eased wheel scrolling on desktop devices
 * and automatically triggers `.scroll-reveal` elements across routes.
 */
export default function SmoothScrollController() {
  const { pathname, search } = useLocation();

  // 1. Desktop momentum-eased wheel scrolling (respects reduced motion & inner scrollables)
  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const isTouch = window.matchMedia?.("(pointer: coarse)")?.matches;
    if (prefersReduced || isTouch) return;

    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let rafId = null;
    let isAnimating = false;

    const hasScrollableParent = (node) => {
      let el = node;
      while (el && el !== document.body && el !== document.documentElement) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
          return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const tick = () => {
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.4) {
        currentY = targetY;
        window.scrollTo({ top: Math.round(currentY), behavior: "instant" });
        isAnimating = false;
        rafId = null;
        return;
      }

      currentY += diff * 0.12;
      window.scrollTo({ top: currentY, behavior: "instant" });
      rafId = requestAnimationFrame(tick);
    };

    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey) return; // Allow browser pinch/zoom
      if (hasScrollableParent(e.target)) return;

      e.preventDefault();

      if (!isAnimating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const delta = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      targetY = Math.min(maxScroll, Math.max(0, targetY + delta * 0.95));

      if (!isAnimating) {
        isAnimating = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const syncScroll = () => {
      if (!isAnimating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", syncScroll, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", syncScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pathname, search]);

  // 2. Global `.scroll-reveal` IntersectionObserver across all pages
  useEffect(() => {
    const elements = document.querySelectorAll(".scroll-reveal:not(.revealed)");
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname, search]);

  return null;
}
