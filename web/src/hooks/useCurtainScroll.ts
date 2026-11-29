import { useEffect, useRef, useState } from 'react';

export const COLLAPSE_SCROLL = 280;
export const NAV_HEIGHT = 72;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function useCurtainScroll() {
  const [smoothProgress, setSmoothProgress] = useState(0);
  const [hideMobileNav, setHideMobileNav] = useState(false);
  const [viewportH, setViewportH] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastScrollYRef = useRef(0);
  const stopTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const target = targetRef.current;
      const next = currentRef.current + (target - currentRef.current) * 0.18;

      if (Math.abs(target - next) < 0.0008) {
        currentRef.current = target;
        setSmoothProgress(target);
        rafRef.current = null;
        return;
      }

      currentRef.current = next;
      setSmoothProgress(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const y = window.scrollY;
      targetRef.current = Math.min(1, Math.max(0, y / COLLAPSE_SCROLL));
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(tick);
      }

      const delta = y - lastScrollYRef.current;
      lastScrollYRef.current = y;
      if (y > 24 && delta > 3) {
        setHideMobileNav(true);
      } else if (delta < -3 || y <= 24) {
        setHideMobileNav(false);
      }

      if (stopTimerRef.current !== null) {
        window.clearTimeout(stopTimerRef.current);
      }
      stopTimerRef.current = window.setTimeout(() => setHideMobileNav(false), 900);
    };

    const onResize = () => setViewportH(window.innerHeight);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (stopTimerRef.current !== null) window.clearTimeout(stopTimerRef.current);
    };
  }, []);

  const eased = easeOutCubic(smoothProgress);
  const expandedHeight = Math.max(360, Math.round(viewportH * 0.64));
  const lift = eased * (expandedHeight - NAV_HEIGHT);
  const mainReveal = Math.min(1, Math.max(0, (eased - 0.12) / 0.88));

  return { eased, expandedHeight, lift, mainReveal, hideMobileNav };
}
